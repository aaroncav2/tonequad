#!/usr/bin/env node
'use strict';
/* Tonequad for Android · fills in your name, email and website everywhere the kit needs them.

     node scripts/fill-in.js --name "Your Full Legal Name" --email "you@example.com" [--url "https://you.github.io/tonequad-android/"] [--dry]

   The kit ships with three placeholders:  YOUR NAME  YOUR EMAIL  YOUR URL
   This replaces them in the few files that hold them (the support and privacy pages, the store text, the Play Console answers).
   You can run it on your own computer, or leave it to the "Fill in my name and email" button under the Actions tab on GitHub.
   --dry shows what would change and changes nothing. After a real run the placeholders are gone, so a second run does nothing. */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const FILES = ['package.json', 'docs/index.html', 'docs/privacy.html', 'play/store-listing.md', 'play/privacy-policy.md', 'play/play-console-answers.md'];
const arg = k => { const i = process.argv.indexOf('--' + k); return i > -1 ? (process.argv[i + 1] || '') : null; };
const dry = process.argv.includes('--dry');
const stop = m => { console.log('::error title=Fill in::' + m); process.exit(1); };

const name = (arg('name') || '').trim().replace(/\s+/g, ' ');
const email = (arg('email') || '').trim();
const url = (arg('url') || '').trim().replace(/\/+$/, '');          // no slash at the end: the files add their own (YOUR URL/privacy.html)
if (!name) stop('Give your name with --name "Your Full Legal Name".');
if (!email) stop('Give an email address with --email you@example.com.');
if (!/^[\p{L}\p{M}0-9 .,'’&()-]{2,80}$/u.test(name)) stop('The name may only use letters, numbers, spaces and . , \' & ( ) - (no colons, quotes or # signs): "' + name + '"');
if (!/^[^\s@<>"'`:;,\\]+@[^\s@<>"'`:;,\\]+\.[^\s@<>"'`:;,\\]{2,}$/.test(email)) stop('That does not look like an email address: "' + email + '"');
if (url && !/^https:\/\/[A-Za-z0-9.-]+(\/[A-Za-z0-9._~\/-]*)?$/.test(url)) stop('The website must start with https:// and use only letters, numbers and . - / : "' + url + '"');

const esc = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const html = s => s.replace(/[&<>"]/g, c => esc[c]);
const json = s => JSON.stringify(s).slice(1, -1);                       // the text as it must be written inside a JSON string
const how = file => file.endsWith('.html') ? html : file.endsWith('.json') ? json : (s => s);
let changed = 0;
for (const f of FILES) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) { console.log('  (skipped, not there: ' + f + ')'); continue; }
  const before = fs.readFileSync(p, 'utf8');
  const e = how(f);
  const fill = line => { let t = line.replace(/YOUR NAME\b/g, () => e(name)).replace(/YOUR EMAIL\b/g, () => e(email)); if (url) t = t.replace(/YOUR URL\b/g, () => url); return t; };
  // a line that explains the placeholders ends with (placeholder note) and is left as it is
  const after = before.split('\n').map(l => (/placeholder note/i.test(l) ? l : fill(l))).join('\n');
  if (after === before) continue;
  if (f.endsWith('.json')) { try { JSON.parse(after); } catch (err) { stop('Filling in ' + f + ' would break it: ' + err.message); } }
  changed++;
  console.log('  ' + (dry ? 'would fill in ' : 'filled in ') + f);
  if (!dry) fs.writeFileSync(p, after);
}
if (!changed) console.log('Nothing to fill in: the placeholders are already gone. To change your details later, edit the files by hand.');
else console.log((dry ? 'Would change ' : 'Changed ') + changed + ' file' + (changed > 1 ? 's' : '') + '.');

/* leftovers: say so, so a missing website does not go unnoticed */
const left = [];
for (const f of FILES) { const p = path.join(root, f); if (fs.existsSync(p) && /YOUR (?:NAME|EMAIL|URL)\b/.test(fs.readFileSync(p, 'utf8').split(/\r?\n/).filter(l => !/placeholder note/i.test(l)).join('\n'))) left.push(f); }
if (!dry && left.length) console.log('Still to fill in: ' + left.join(', ') + (url ? '' : ' (run it again with --url once you know your website address)') + '.');
