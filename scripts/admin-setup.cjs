#!/usr/bin/env node
/**
 * Generates the admin credentials for the environment.
 *
 *   node scripts/admin-setup.cjs
 *
 * Asks for the admin password and the secret keyword (both hidden), then prints
 * ADMIN_JWT_SECRET, ADMIN_PASSWORD_HASH, ADMIN_KEYWORD_HASH, ADMIN_SECRET_PATH and
 * ADMIN_TOTP_SECRET lines to paste into .env.local and into your hosting
 * provider's environment settings. Neither the password nor the keyword is stored.
 *
 * The keyword is what you type in the Ctrl+K box (then Enter) to reach the admin sign-in.
 */
const crypto = require('node:crypto');

function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) return reject(new Error('Run this in an interactive terminal.'));
    process.stdout.write(prompt);
    let value = '';
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\u0003') { process.stdout.write('\n'); process.exit(130); }
        if (ch === '\r' || ch === '\n') {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off('data', onData);
          process.stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    process.stdin.on('data', onData);
  });
}

function weak(password) {
  if (password.length < 12) return 'Use at least 12 characters.';
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (classes < 3) return 'Mix at least three of: lowercase, uppercase, digits, symbols.';
  if (/password|admin|tomato|123456|qwerty/i.test(password)) return 'Avoid common words like "password", "admin" or "tomato".';
  return null;
}

(async () => {
  const password = await askHidden('Admin password (not shown): ');
  const problem = weak(password);
  if (problem) { console.error(`Too weak: ${problem}`); process.exit(1); }
  const again = await askHidden('Repeat password: ');
  if (again !== password) { console.error('Passwords do not match.'); process.exit(1); }

  const N = 16384, r = 8, p = 1;
  const keyword = (await askHidden('Secret keyword for the Ctrl+K box (not shown): ')).trim();
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(keyword)) { console.error('Keyword: 8-64 letters, digits, - or _.'); process.exit(1); }
  const keywordHash = crypto.createHash('sha256').update(keyword).digest('hex');
  const secretPath = crypto.randomBytes(18).toString('base64url');
  // 20 random bytes in base32 for authenticator apps (RFC 6238).
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const b of crypto.randomBytes(20)) bits += b.toString(2).padStart(8, '0');
  let totp = '';
  for (let i = 0; i + 5 <= bits.length; i += 5) totp += alphabet[parseInt(bits.slice(i, i + 5), 2)];

  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N, r, p, maxmem: 256 * 1024 * 1024 });
  const secret = crypto.randomBytes(48).toString('base64url');

  console.log('\nAdd these to .env.local and to your hosting environment variables:\n');
  console.log('ADMIN_EMAIL=you@example.com');
  console.log(`ADMIN_JWT_SECRET=${secret}`);
  // Each $ is escaped: Next.js expands $NAME inside .env files and would cut the hash short.
  const passwordHash = `scrypt$${N}$${r}$${p}$${salt.toString('base64')}$${hash.toString('base64')}`;
  console.log(`ADMIN_PASSWORD_HASH=${passwordHash.replace(/\$/g, '\\$')}`);
  console.log('  (.env.local needs the backslashes; in a hosting dashboard such as Vercel, paste it without them)');
  console.log(`ADMIN_KEYWORD_HASH=${keywordHash}`);
  console.log(`ADMIN_SECRET_PATH=${secretPath}`);
  console.log(`ADMIN_TOTP_SECRET=${totp}`);
  console.log('\nReplace you@example.com with the email you will sign in with. Keep these values secret.');
  console.log('ADMIN_TOTP_SECRET is optional (two-factor sign-in). To use it, add it to an authenticator app:');
  console.log(`  otpauth://totp/TomatoAI%20Admin?secret=${totp}&issuer=TomatoAI`);
  console.log('Leave it out to sign in with email and password only.');
})().catch((e) => { console.error(e.message); process.exit(1); });
