export function getTicketVerificationUrl(token: string, currentOrigin: string, publicAppUrl?: string): string {
  const baseUrl = publicAppUrl?.trim() || currentOrigin;
  return new URL(`/verify/${encodeURIComponent(token)}`, baseUrl).toString();
}
