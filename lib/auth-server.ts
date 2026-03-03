/**
 * Stub for getServerSession. CareSync uses Laravel for auth; session is
 * validated via token on the client. API routes that need auth should
 * validate the Bearer token with Laravel or return 401.
 */
export type Session = {
  user?: { name?: string; email?: string; image?: string };
  expires?: string;
} | null;

/** Optional argument for compatibility with existing getServerSession(options) calls. */
export async function getServerSession(): Promise<Session> {
  return null;
}

/** Stub for next-auth authOptions; not used when using Laravel auth. */
export const authOptions = {};
