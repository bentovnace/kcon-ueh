import { GoogleWorkspaceUehProvider, type FetchLike } from './googleWorkspaceProvider.js';
import { OfficialUehApiProvider } from './officialUehApiProvider.js';
import type { UehProvider, UehProviderMode } from './types.js';

export * from './types.js';
export { parseUehIcsTimetable } from './icsParser.js';
export { GoogleWorkspaceUehProvider } from './googleWorkspaceProvider.js';
export { OfficialUehApiProvider } from './officialUehApiProvider.js';

export interface CreateUehProviderOptions {
  fetcher?: FetchLike;
}

export function createUehProvider(
  env: Record<string, string | undefined> = process.env,
  options: CreateUehProviderOptions = {},
): UehProvider {
  const mode: UehProviderMode =
    env.UEH_PROVIDER_MODE === 'official-ueh' ? 'official-ueh' : 'google-workspace';

  if (mode === 'official-ueh') {
    return new OfficialUehApiProvider({
      apiBaseUrl: env.UEH_API_BASE_URL,
      ssoIssuer: env.UEH_SSO_ISSUER,
      clientId: env.UEH_CLIENT_ID,
      clientSecret: env.UEH_CLIENT_SECRET,
    });
  }

  return new GoogleWorkspaceUehProvider({
    googleClientId: env.GOOGLE_OAUTH_CLIENT_ID || env.GOOGLE_CLIENT_ID,
    restrictToAcademicDomains: env.UEH_STRICT_EDU_ONLY === 'true',
    fetcher: options.fetcher,
  });
}
