#!/usr/bin/env node
/**
 * Checks your admin sign-in settings locally, without starting the site.
 *
 *   node scripts/admin-check.cjs
 *
 * Reads .env / .env.local the same way Next.js does, then tells you:
 *   - which email the server expects,
 *   - whether the password you type matches ADMIN_PASSWORD_HASH,
 *   - the 6-digit code the server accepts right now (compare it with your authenticator app).
 * Nothing is sent anywhere and nothing is written.
 */
const crypto = require('node:crypto');
const path = require('node:path');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(path.join(__dirname, '..'), true, { info() {}, error() {} });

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

function base32Decode(input) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const ch of input.replace(/=+$/, '').toUpperCase()) {
    const i = alphabet.indexOf(ch);
    if (i < 0) throw new Error('ADMIN_TOTP_SECRET has a character that is not base32.');
    bits += i.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function totpAt(secret, step) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', secret).update(msg).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

(async () => {
  const env = process.env;
  const missing = ['ADMIN_EMAIL', 'ADMIN_PASSWORD_HASH', 'ADMIN_JWT_SECRET', 'ADMIN_KEYWORD_HASH', 'ADMIN_SECRET_PATH'].filter((k) => !env[k]);
  if (missing.length) console.log(`Missing: ${missing.join(', ')} (admin sign-in stays off until they are set).`);

  console.log(`Email to type:  ${(env.ADMIN_EMAIL || '').trim().toLowerCase() || '(not set)'}`);

  const stored = env.ADMIN_PASSWORD_HASH || '';
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    console.log('ADMIN_PASSWORD_HASH is damaged. In .env.local every $ must be written as \\$ (Next.js eats bare $). Run node scripts/admin-setup.cjs again.');
  } else {
    const password = await askHidden('Type the admin password to test (not shown): ');
    const [, n, r, p, salt, hash] = parts;
    const expected = Buffer.from(hash, 'base64');
    const derived = crypto.scryptSync(password, Buffer.from(salt, 'base64'), expected.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: 256 * 1024 * 1024 });
    console.log(crypto.timingSafeEqual(derived, expected)
      ? 'Password:       MATCHES'
      : 'Password:       does NOT match. Use the one you typed into admin-setup.cjs, or run it again to set a new one.');
  }

  if (env.ADMIN_TOTP_SECRET) {
    const secret = base32Decode(env.ADMIN_TOTP_SECRET);
    const step = Math.floor(Date.now() / 30_000);
    const left = 30 - (Math.floor(Date.now() / 1000) % 30);
    console.log(`Code right now: ${totpAt(secret, step)} (changes in ${left}s; the one before and after are accepted too)`);
    console.log('If your authenticator app shows a different code, re-add the key in the app (Enter a setup key, time-based),');
    console.log('copying the ADMIN_TOTP_SECRET value exactly, and make sure the phone sets its time automatically.');
  } else {
    console.log('ADMIN_TOTP_SECRET is not set, so no code is needed (leave the code box empty).');
  }
  console.log('After changing .env.local, restart the dev server. Restarting also clears the 5-try lockout.');
})().catch((e) => { console.error(e.message); process.exit(1); });
