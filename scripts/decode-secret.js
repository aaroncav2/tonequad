#!/usr/bin/env node
'use strict';
/* Tonequad for Android · turns a secret that was saved as base64 text back into a file.

     node scripts/decode-secret.js NAME_OF_THE_SECRET path/to/output-file [--expect=keystore]

   GitHub secrets can only hold text, so your keystore file is kept there as base64 text. The text is read from an environment
   variable (never typed on the command line, so it cannot show up in the log). --expect=keystore makes a quick check of what came
   out, which catches the usual mistake of pasting the file's name, its path or its raw contents instead of its base64 text:
   a keystore is either a Java keystore (starts with the bytes FE ED FE ED) or a PKCS12 file (starts with the byte 0x30).      */

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const expect = (args.find(a => a.startsWith('--expect=')) || '').slice(9);
const [name, out] = args.filter(a => !a.startsWith('--'));
const fail = msg => { console.log('::error title=Secret problem::' + msg); process.exit(1); };

if (!name || !out) { console.error('usage: node scripts/decode-secret.js NAME_OF_THE_SECRET output-file [--expect=keystore]'); process.exit(2); }
const raw = process.env[name];
if (!raw || !raw.trim()) fail('The secret ' + name + ' is empty or missing. Add it under Settings > Secrets and variables > Actions (README, Part C).');

const text = raw.replace(/\s+/g, '');
if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(text)) fail('The secret ' + name + ' is not base64 text. It should be one long line of letters and numbers made from the keystore file (README, "Turning a file into text").');
const buf = Buffer.from(text.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
if (buf.length < 64) fail('The secret ' + name + ' is too short to be the real file (' + buf.length + ' bytes). Did the whole text get pasted?');

if (expect === 'keystore') {
  const jks = buf[0] === 0xfe && buf[1] === 0xed && buf[2] === 0xfe && buf[3] === 0xed;
  const p12 = buf[0] === 0x30;
  if (!jks && !p12) fail('The secret ' + name + ' does not decode to a keystore file. Make the text from the .jks file itself, not from its name or path.');
}

fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, buf, { mode: 0o600 });
console.log('wrote ' + out + ' (' + buf.length + ' bytes) from the secret ' + name);
