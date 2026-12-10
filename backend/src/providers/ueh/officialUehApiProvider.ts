import { AppError } from '../../services/validation.js';
import type { DrlGroup, PersonalEvent } from '../../types/kcon.js';
import type {
  FetchTimetableInput,
  UehProvider,
  UehProviderStatus,
  UehStudentIdentity,
  VerifyStudentAuthInput,
} from './types.js';

export interface OfficialUehApiConfig {
  apiBaseUrl: string;
  ssoIssuer: string;
  clientId: string;
  clientSecret: string;
}

export class OfficialUehApiProvider implements UehProvider {
  private readonly config: OfficialUehApiConfig;

  constructor(config: Partial<OfficialUehApiConfig> = {}) {
    this.config = {
      apiBaseUrl: (config.apiBaseUrl ?? '').trim(),
      ssoIssuer: (config.ssoIssuer ?? '').trim(),
      clientId: (config.clientId ?? '').trim(),
      clientSecret: (config.clientSecret ?? '').trim(),
    };
  }

  private get missingEnvKeys(): string[] {
    const missing: string[] = [];
    if (!this.config.apiBaseUrl) missing.push('UEH_API_BASE_URL');
    if (!this.config.ssoIssuer) missing.push('UEH_SSO_ISSUER');
    if (!this.config.clientId) missing.push('UEH_CLIENT_ID');
    if (!this.config.clientSecret) missing.push('UEH_CLIENT_SECRET');
    return missing;
  }

  private notConfiguredError(capability: string): AppError {
    const missing = this.missingEnvKeys;
    const missingDesc =
      missing.length > 0
        ? `Thiếu cấu hình: ${missing.join(', ')}.`
        : 'Chưa hoàn tất kết nối chứng chỉ tích hợp chính thức từ Phòng CNTT UEH.';
    return new AppError(
      501,
      'NOT_CONFIGURED',
      `Chế độ Official UEH API cho "${capability}" chưa được cấu hình. ${missingDesc}`,
    );
  }

  async verifyStudentAuth(_input: VerifyStudentAuthInput): Promise<UehStudentIdentity> {
    throw this.notConfiguredError('verifyStudentAuth');
  }

  async fetchTimetable(_input: FetchTimetableInput): Promise<PersonalEvent[]> {
    throw this.notConfiguredError('fetchTimetable');
  }

  async fetchDrlSnapshot(_studentId: string): Promise<DrlGroup[] | null> {
    throw this.notConfiguredError('fetchDrlSnapshot');
  }

  getStatus(): UehProviderStatus {
    const missing = this.missingEnvKeys;
    const officialApiConfigured = missing.length === 0;
    return {
      mode: 'official-ueh',
      ready: false,
      supportedModes: ['google-workspace', 'official-ueh'],
      allowedDomains: ['st.ueh.edu.vn', 'ueh.edu.vn'],
      googleOidcConfigured: false,
      officialApiConfigured,
      capabilities: {
        studentSso: false,
        icsTimetableImport: false,
        liveOfficialTimetableApi: false,
        liveOfficialDrlApi: false,
      },
      diagnostics:
        missing.length > 0
          ? `Official UEH API chưa cấu hình đầy đủ (${missing.join(', ')}).`
          : 'Official UEH API adapter đã nhận cấu hình biến môi trường, chờ kích hoạt endpoint từ Phòng CNTT UEH.',
    };
  }
}
