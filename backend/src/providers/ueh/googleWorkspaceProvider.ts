import {
  DEFAULT_STUDENT_EMAIL,
  DEFAULT_STUDENT_ID,
  DEFAULT_STUDENT_NAME,
} from '../../db/seed.js';
import {
  AppError,
  deriveStudentProfileFromEmail,
  isValidEduEmail,
  isValidEmail,
} from '../../services/validation.js';
import type { DrlGroup, PersonalEvent } from '../../types/kcon.js';
import { parseUehIcsTimetable } from './icsParser.js';
import type {
  FetchTimetableInput,
  UehProvider,
  UehProviderStatus,
  UehStudentIdentity,
  VerifyStudentAuthInput,
} from './types.js';

export type FetchLike = (
  input: string | URL,
  init?: RequestInit,
) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export interface GoogleWorkspaceProviderOptions {
  googleClientId?: string;
  fetcher?: FetchLike;
  restrictToAcademicDomains?: boolean;
}

interface GoogleTokenInfoResponse {
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  aud?: string;
  hd?: string;
}

const ALLOWED_DOMAINS = ['st.ueh.edu.vn', 'ueh.edu.vn', '*.edu.vn', '*.edu'];

export class GoogleWorkspaceUehProvider implements UehProvider {
  private readonly googleClientId: string;
  private readonly fetcher: FetchLike;
  private readonly restrictToAcademicDomains: boolean;

  constructor(options: GoogleWorkspaceProviderOptions = {}) {
    this.googleClientId = (options.googleClientId ?? '').trim();
    this.restrictToAcademicDomains = Boolean(options.restrictToAcademicDomains);
    this.fetcher =
      options.fetcher ??
      (async (input, init) => {
        const res = await fetch(input, init);
        return {
          ok: res.ok,
          status: res.status,
          json: () => res.json(),
        };
      });
  }

  private extractDomain(email: string): string {
    const parts = email.split('@');
    return (parts[1] ?? '').toLowerCase();
  }

  private assertAcademicDomain(email: string, hd?: string): string {
    if (!isValidEmail(email)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Vui lòng cung cấp địa chỉ email hợp lệ.');
    }
    const domain = this.extractDomain(email);
    if (this.restrictToAcademicDomains) {
      if (!isValidEduEmail(email)) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Vui lòng sử dụng email UEH hoặc tên miền giáo dục hợp lệ (@st.ueh.edu.vn, @ueh.edu.vn, .edu).',
        );
      }
      if (hd && !/\.edu(\.[a-z]{2,})?$/i.test(hd.trim())) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Google Workspace domain (hd) không thuộc hệ thống giáo dục UEH (.edu).',
        );
      }
    }
    return domain;
  }

  async verifyStudentAuth(input: VerifyStudentAuthInput): Promise<UehStudentIdentity> {
    if (input.idToken !== undefined && input.idToken !== null && typeof input.idToken !== 'string') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Google id_token phải là chuỗi JWT hợp lệ.');
    }
    if (
      input.accessToken !== undefined &&
      input.accessToken !== null &&
      typeof input.accessToken !== 'string'
    ) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Google access_token phải là chuỗi hợp lệ.');
    }
    if (input.email !== undefined && input.email !== null && typeof input.email !== 'string') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Email UEH phải là chuỗi ký tự.');
    }

    const idToken = typeof input.idToken === 'string' ? input.idToken.trim() : '';
    const accessToken = typeof input.accessToken === 'string' ? input.accessToken.trim() : '';
    const rawEmail = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const explicitName =
      typeof input.fullName === 'string' && input.fullName.trim()
        ? input.fullName.trim()
        : typeof input.userName === 'string' && input.userName.trim()
          ? input.userName.trim()
          : '';

    if (accessToken) {
      let userRes: { ok: boolean; status: number; json(): Promise<unknown> };
      try {
        userRes = await this.fetcher('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
      } catch {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Không thể xác thực Google OAuth access_token vào lúc này.',
        );
      }

      if (!userRes.ok) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Google OAuth access_token không hợp lệ hoặc đã hết hạn.',
        );
      }

      const payload = (await userRes.json()) as GoogleTokenInfoResponse;
      const verifiedEmail = String(payload.email ?? '').trim().toLowerCase();
      const emailVerified =
        payload.email_verified === undefined ||
        payload.email_verified === true ||
        payload.email_verified === 'true';

      if (!verifiedEmail || !emailVerified) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Tài khoản Google chưa xác minh email UEH.',
        );
      }

      const domain = this.assertAcademicDomain(verifiedEmail, payload.hd);
      const profile = deriveStudentProfileFromEmail(verifiedEmail);

      return {
        email: profile.email,
        userName: explicitName || (payload.name && payload.name.trim()) || profile.userName,
        studentId: profile.studentId,
        domain,
        verifiedVia: 'google-oauth',
        hd: payload.hd,
      };
    }

    if (idToken) {
      let tokenRes: { ok: boolean; status: number; json(): Promise<unknown> };
      try {
        tokenRes = await this.fetcher(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
        );
      } catch {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Không thể xác thực Google id_token vào lúc này.',
        );
      }

      if (!tokenRes.ok) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Google id_token không hợp lệ hoặc đã hết hạn.',
        );
      }

      const payload = (await tokenRes.json()) as GoogleTokenInfoResponse;
      const verifiedEmail = String(payload.email ?? '').trim().toLowerCase();
      const emailVerified =
        payload.email_verified === true || payload.email_verified === 'true';

      if (!verifiedEmail || !emailVerified) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Tài khoản Google chưa xác minh email UEH.',
        );
      }

      if (this.googleClientId && payload.aud !== this.googleClientId) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Google id_token không khớp GOOGLE_CLIENT_ID của hệ thống KCON.',
        );
      }

      const domain = this.assertAcademicDomain(verifiedEmail, payload.hd);
      const profile = deriveStudentProfileFromEmail(verifiedEmail);

      return {
        email: profile.email,
        userName: explicitName || (payload.name && payload.name.trim()) || profile.userName,
        studentId: profile.studentId,
        domain,
        verifiedVia: 'google-oidc',
        hd: payload.hd,
      };
    }

    if (!rawEmail) {
      return {
        email: DEFAULT_STUDENT_EMAIL,
        userName: explicitName || DEFAULT_STUDENT_NAME,
        studentId: DEFAULT_STUDENT_ID,
        domain: 'st.ueh.edu.vn',
        verifiedVia: 'workspace-email',
      };
    }

    const domain = this.assertAcademicDomain(rawEmail);
    const profile = deriveStudentProfileFromEmail(rawEmail);
    return {
      email: profile.email,
      userName: explicitName || profile.userName,
      studentId: profile.studentId,
      domain,
      verifiedVia: 'workspace-email',
    };
  }

  async fetchTimetable(input: FetchTimetableInput): Promise<PersonalEvent[]> {
    if (typeof input.icsText !== 'string' || !input.icsText.trim()) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Vui lòng cung cấp chuỗi nội dung tệp lịch .ics (icsText).',
      );
    }
    return parseUehIcsTimetable(input.icsText);
  }

  async fetchDrlSnapshot(_studentId: string): Promise<DrlGroup[] | null> {
    return null;
  }

  getStatus(): UehProviderStatus {
    return {
      mode: 'google-workspace',
      ready: true,
      supportedModes: ['google-workspace', 'official-ueh'],
      allowedDomains: this.restrictToAcademicDomains ? ALLOWED_DOMAINS : ['*'],
      googleOidcConfigured: Boolean(this.googleClientId),
      googleClientId: this.googleClientId || undefined,
      officialApiConfigured: false,
      capabilities: {
        studentSso: true,
        icsTimetableImport: true,
        liveOfficialTimetableApi: false,
        liveOfficialDrlApi: false,
      },
      diagnostics: !this.restrictToAcademicDomains
        ? 'Google OAuth mở rộng cho phép mọi email hợp lệ (chế độ test) và bộ đọc lịch .ics đã sẵn sàng.'
        : this.googleClientId
          ? 'Google Workspace UEH OIDC (strict aud) và bộ đọc lịch .ics đã sẵn sàng.'
          : 'Google Workspace UEH (.edu) và bộ đọc lịch .ics đã sẵn sàng.',
    };
  }
}
