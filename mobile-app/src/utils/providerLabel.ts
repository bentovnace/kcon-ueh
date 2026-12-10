export function getProviderLabel(mode?: string): string {
  return mode === 'official-ueh' ? 'UEH SSO' : 'UEH Workspace';
}
