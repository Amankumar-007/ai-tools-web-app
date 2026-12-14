#!/usr/bin/env node
/**
 * Saves your Supabase service_role key into .env.local, safely.
 *
 *   node scripts/set-supabase-key.cjs
 *
 * 1. Asks for the key (hidden while you paste it; right-click or Ctrl+V to paste, then Enter).
 * 2. Checks it is the service_role key of THIS project (not the anon key, not another project).
 * 3. Writes SUPABASE_SERVICE_ROLE_KEY=... into .env.local (replacing an old line if there is one).
 * 4. Tests it against Supabase and lists which SQL files still need to be run.
 *
 * Where to find the key: Supabase → Project Settings → API Keys → "service_role" (secret) → Reveal → copy.
 * The key is only sent to your own Supabase project. Never share it or put it in NEXT_PUBLIC_ variables.
 */
const fs = require('node:fs');
const path = require('node:path');
const { loadEnvConfig } = require('@next/env');

const root = path.join(__dirname, '..');
loadEnvConfig(root, true, { info() {}, error() {} });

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
          return resolve(value.trim());
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    process.stdin.on('data', onData);
  });
}

function projectRef(url) {
  try { return new URL(url).hostname.split('.')[0]; } catch { return ''; }
}

/** Returns an error message, or null when the key looks right for this project. */
function checkKey(key, url) {
  if (/^sb_publishable_/.test(key)) return 'That is the publishable (public) key. Copy the secret / service_role key instead.';
  if (/^sb_secret_/.test(key)) return null; // New-style secret key: no claims to inspect, the live test below checks it.
  const parts = key.split('.');
  if (parts.length !== 3 || !key.startsWith('eyJ')) return 'That does not look like a Supabase key (it should start with "eyJ").';
  let claims;
  try { claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')); } catch { return 'The key could not be read; copy it again in full.'; }
  if (claims.role === 'anon') return 'That is the anon (public) key. Copy the service_role (secret) key instead.';
  if (claims.role !== 'service_role') return `This key's role is "${claims.role}", not "service_role".`;
  const ref = projectRef(url);
  if (ref && claims.ref && claims.ref !== ref) return `This key belongs to another Supabase project (${claims.ref}), not ${ref}.`;
  return null;
}

function saveToEnvLocal(key) {
  const file = path.join(root, '.env.local');
  let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const line = `SUPABASE_SERVICE_ROLE_KEY=${key}`;
  if (/^SUPABASE_SERVICE_ROLE_KEY=.*$/m.test(text)) text = text.replace(/^SUPABASE_SERVICE_ROLE_KEY=.*$/m, line);
  else text = `${text}${text && !text.endsWith('\n') ? '\n' : ''}\n# Supabase service role (server only, never public)\n${line}\n`;
  fs.writeFileSync(file, text);
}

async function liveTest(url, key) {
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const users = await fetch(`${url}/auth/v1/admin/users?page=1&per_page=1`, { headers });
  if (!users.ok) return { ok: false, why: `Supabase refused the key (${users.status}). Copy it again from Project Settings → API Keys.` };
  const tables = [
    ['ai_tools', 'supabase-schema.sql'],
    ['growth_payments', 'supabase-growth.sql'],
    ['short_links', 'supabase-short-links.sql'],
    ['community_posts', 'supabase-community.sql'],
    ['admin_audit_log', 'supabase-community.sql'],
  ];
  const missing = new Set();
  for (const [table, file] of tables) {
    // limit=0: asks only whether the table exists, reads no rows.
    const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=0`, { headers });
    if (!res.ok) missing.add(file);
  }
  return { ok: true, missing: [...missing] };
}

(async () => {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  if (!url) { console.error('NEXT_PUBLIC_SUPABASE_URL is not set in .env or .env.local.'); process.exit(1); }
  console.log(`Supabase project: ${projectRef(url)}`);
  console.log('Paste the service_role key (it will not be shown), then press Enter.');
  const key = await askHidden('Key: ');
  const problem = checkKey(key, url);
  if (problem) { console.error(`Not saved. ${problem}`); process.exit(1); }

  let result;
  try { result = await liveTest(url, key); } catch { result = { ok: true, offline: true }; }
  if (!result.ok) { console.error(`Not saved. ${result.why}`); process.exit(1); }

  saveToEnvLocal(key);
  console.log('Saved SUPABASE_SERVICE_ROLE_KEY in .env.local.');
  if (result.offline) console.log('Could not reach Supabase to test it (offline?); it will be checked when the site runs.');
  else if (result.missing.length) {
    console.log('Key works. Still to run in Supabase → SQL Editor (in this order):');
    for (const f of ['supabase-schema.sql', 'supabase-hardening.sql', 'supabase-growth.sql', 'supabase-short-links.sql', 'supabase-community.sql']) {
      if (result.missing.includes(f) || (f === 'supabase-hardening.sql' && result.missing.length)) console.log(`  - ${f}`);
    }
  } else console.log('Key works and all tables exist.');
  console.log('Now restart the dev server (stop it with Ctrl+C, then npm run dev).');
})().catch((e) => { console.error(e.message); process.exit(1); });
