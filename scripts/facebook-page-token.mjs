// Save a never-expiring Zebron Facebook Page token in FACEBOOK_PAGE_TOKEN.
//
// 1. Graph API Explorer: Meta App "Zebron Integration", User Token with
//    pages_show_list, pages_read_engagement, pages_manage_posts and
//    business_management; Generate Access Token (tick the Zebron Page).
// 2. Access Token Tool (the (i) next to the token): Extend Access Token,
//    and copy the extended token.
// 3. Run:  node scripts/facebook-page-token.mjs  and paste the token when asked
//    (right-click or Ctrl+V; nothing shows while you paste), then Enter.
//
// The script asks Facebook for the Zebron Page's token (me/accounts), checks
// it never expires and saves it as the secret. Tokens are never printed.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PAGE_ID = '1555460244308752';
const GRAPH = 'https://graph.facebook.com/v26.0/';

const fail = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

// Ask for the token without echoing it.
const askHidden = (question) =>
  new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    let value = '';
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off('data', onData);
          process.stdout.write('\n');
          resolve(value.trim());
          return;
        }
        if (ch === '\u0003') process.exit(1); // Ctrl+C
        if (ch === '\b' || ch === '\u007f') value = value.slice(0, -1); // Backspace
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });

const graph = async (pathAndQuery, token) => {
  const response = await fetch(GRAPH + pathAndQuery, { headers: { Authorization: `Bearer ${token}` } });
  const body = await response.json();
  if (body.error) fail(`Facebook said: ${body.error.message}`);
  return body;
};

const userToken = await askHidden('Paste the EXTENDED user token, then press Enter (it stays hidden): ');
if (!/^EAA[A-Za-z0-9]+$/.test(userToken)) {
  fail('That does not look like a Facebook token (they start with EAA). Copy the extended token from the Access Token Tool and run this again.');
}

const user = await graph(`debug_token?input_token=${encodeURIComponent(userToken)}`, userToken);
if (user.data.type === 'PAGE') {
  fail('That is already a Page token. Copy the extended USER token (from Extend Access Token) instead.');
}
if (user.data.expires_at !== 0 && user.data.expires_at * 1000 - Date.now() < 7 * 24 * 3600 * 1000) {
  fail('That user token is short-lived. In the Access Token Tool click "Extend Access Token", copy the new token and run this again.');
}

const accounts = await graph('me/accounts?fields=id,name,access_token&limit=100', userToken);
const page = accounts.data.find((entry) => entry.id === PAGE_ID);
if (!page) {
  fail('The Zebron Page is not in me/accounts for this token. Generate the token again and tick the Zebron Page (and its business) in the pop-up.');
}

const check = await graph(`debug_token?input_token=${encodeURIComponent(page.access_token)}`, page.access_token);
if (check.data.type !== 'PAGE' || check.data.expires_at !== 0) {
  fail(`The Page token is not a never-expiring Page token (type ${check.data.type}). Extend the user token first.`);
}

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'zb-fb-')), 'token');
fs.writeFileSync(file, page.access_token, { mode: 0o600 });
try {
  execFileSync('npx.cmd', ['firebase', 'functions:secrets:set', 'FACEBOOK_PAGE_TOKEN', '--data-file', file], {
    stdio: 'inherit', // answer N if it asks to redeploy; deploy postToFacebookPage afterwards
    shell: true,
  });
} finally {
  fs.rmSync(path.dirname(file), { recursive: true, force: true });
}

console.log(`\nSaved the token for the "${page.name}" Page (${PAGE_ID}): a Page token that never expires.`);
console.log('Next: redeploy postToFacebookPage so it uses the new token.');
