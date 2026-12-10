import type { DrlGroup, PersonalEvent } from '../../types/kcon.js';

export type UehProviderMode = 'google-workspace' | 'official-ueh';

export interface UehStudentIdentity {
  email: string;
  userName: string;
  studentId: string;
  domain: string;
  verifiedVia: 'google-oidc' | 'google-oauth' | 'workspace-email' | 'official-ueh';
  hd?: string;
}

export interface VerifyStudentAuthInput {
  idToken?: unknown;
  accessToken?: unknown;
  email?: unknown;
  fullName?: unknown;
  userName?: unknown;
}

export interface FetchTimetableInput {
  icsText?: unknown;
  studentId?: string;
}

export interface UehProviderStatus {
  mode: UehProviderMode;
  ready: boolean;
  supportedModes: UehProviderMode[];
  allowedDomains: string[];
  googleOidcConfigured: boolean;
  googleClientId?: string;
  officialApiConfigured: boolean;
  capabilities: {
    studentSso: boolean;
    icsTimetableImport: boolean;
    liveOfficialTimetableApi: boolean;
    liveOfficialDrlApi: boolean;
  };
  diagnostics: string;
}

export interface UehProvider {
  verifyStudentAuth(input: VerifyStudentAuthInput): Promise<UehStudentIdentity>;
  fetchTimetable(input: FetchTimetableInput): Promise<PersonalEvent[]>;
  fetchDrlSnapshot(studentId: string): Promise<DrlGroup[] | null>;
  getStatus(): UehProviderStatus;
}
