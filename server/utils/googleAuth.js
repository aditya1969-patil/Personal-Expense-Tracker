import { OAuth2Client } from "google-auth-library";

// Verifies a Google ID token (the "credential" from Google Identity
// Services). No client secret is needed for this flow — only the client ID,
// which is checked as the token audience. Tests inject a fake verifier via
// setGoogleVerifierForTests so no real Google call is made.
let testVerifier = null;
export const setGoogleVerifierForTests = (fn) => {
  testVerifier = fn;
};

export const isGoogleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID);

export async function verifyGoogleIdToken(credential) {
  if (testVerifier) return testVerifier(credential);
  const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  const ticket = await client.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  return ticket.getPayload();
}
