// Generates the Apple "client secret" JWT that Supabase needs for Sign in with Apple.
// Usage: node scripts/apple-secret.mjs <TEAM_ID> <KEY_ID> <path-to-AuthKey.p8> [services-id]
// The .p8 never leaves your computer. The secret is valid ~6 months (Apple's maximum): re-run before it expires.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [teamId, keyId, p8Path, servicesId = 'com.forge.skills.web'] = process.argv.slice(2);
if (!teamId || !keyId || !p8Path) {
  console.error('Usage: node scripts/apple-secret.mjs <TEAM_ID> <KEY_ID> <path-to-.p8> [services-id]');
  process.exit(1);
}

const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const exp = now + 60 * 60 * 24 * 180; // 180 days
const head = b64({ alg: 'ES256', kid: keyId, typ: 'JWT' });
const body = b64({ iss: teamId, iat: now, exp, aud: 'https://appleid.apple.com', sub: servicesId });
const key = createPrivateKey(readFileSync(p8Path, 'utf8'));
const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');

console.log(`${head}.${body}.${sig}`);
console.error(`\nExpires ${new Date(exp * 1000).toDateString()}. Paste the line above into Supabase > Apple > Secret Key.`);
