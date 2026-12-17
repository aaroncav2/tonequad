#!/usr/bin/env node
'use strict';
/* Tonequad for Android · signs the app bundle (.aab) with your upload key, then checks the signature.

     node scripts/sign-aab.js <unsigned.aab> <signed.aab> --keystore <file> --alias <key name>

   The passwords come from the environment, never from the command line (so they cannot show up in a log):
     ANDROID_KEYSTORE_PASSWORD   the keystore password
     ANDROID_KEY_PASSWORD        the key password. Leave it empty when it is the same as the keystore password (the usual case).

   Google Play wants a bundle signed with the "jar signature" that Java's jarsigner makes. Gradle does not do that for you when
   the project has no signing settings, which is why this small step exists. It prints the fingerprint of the key it used, so you
   can compare it with the "Upload key certificate" on the App signing page of Play Console.                      */

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const argv = process.argv.slice(2);
const flag = k => { const i = argv.indexOf('--' + k); return i > -1 ? argv[i + 1] : ''; };
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const [input, output] = positional;
const keystore = flag('keystore'), alias = flag('alias');
const fail = m => { console.log('::error title=Signing::' + m); process.exit(1); };
const javaBin = n => { const h = process.env.JAVA_HOME; const p = h && path.join(h, 'bin', n + (process.platform === 'win32' ? '.exe' : '')); return p && fs.existsSync(p) ? p : n; };

if (!input || !output || !keystore || !alias) { console.error('usage: node scripts/sign-aab.js unsigned.aab signed.aab --keystore keystore.jks --alias key-name'); process.exit(2); }
if (!process.env.ANDROID_KEYSTORE_PASSWORD) fail('ANDROID_KEYSTORE_PASSWORD is empty. Add it as a secret (README, Part C).');
if (!fs.existsSync(input)) fail('The bundle to sign is not there: ' + input + '. The Gradle build step must have failed before this.');
if (!fs.existsSync(keystore)) fail('The keystore file is not there: ' + keystore);
if (path.resolve(input) === path.resolve(output)) fail('Give a different file name for the signed bundle.');

const env = Object.assign({}, process.env);
const run = (bin, args) => cp.spawnSync(javaBin(bin), args, { encoding: 'utf8', env, maxBuffer: 1 << 26 });
const missing = r => r.error && r.error.code === 'ENOENT';

/* 1. look at the key: which kind, who it belongs to, how long it is valid, and its fingerprint */
const list = run('keytool', ['-list', '-v', '-keystore', keystore, '-storepass:env', 'ANDROID_KEYSTORE_PASSWORD', '-alias', alias]);
if (missing(list)) fail('Java\'s keytool was not found. Install a JDK (the workflow does this with setup-java).');
if (list.status !== 0) {
  const msg = (list.stdout || '') + (list.stderr || '');
  if (/password was incorrect|tampered|Keystore was tampered/i.test(msg)) fail('The keystore password is wrong, or the ANDROID_KEYSTORE_BASE64 secret is not the keystore file. Check ANDROID_KEYSTORE_PASSWORD (README, Part C).');
  if (/does not exist|not exist/i.test(msg)) {
    const all = run('keytool', ['-list', '-keystore', keystore, '-storepass:env', 'ANDROID_KEYSTORE_PASSWORD']);
    const names = ((all.stdout || '').match(/^([^,\s][^,\n]*),\s.*(?:PrivateKeyEntry|trustedCertEntry)/gm) || []).map(l => l.split(',')[0]);
    fail('There is no key called "' + alias + '" in the keystore' + (names.length ? '. The keys in it are: ' + names.join(', ') + '. Put one of those names in the ANDROID_KEY_ALIAS secret.' : '.'));
  }
  fail('keytool could not read the keystore: ' + msg.split('\n').filter(Boolean).slice(0, 3).join(' | '));
}
const info = list.stdout;
const field = re => { const m = info.match(re); return m ? m[1].trim() : ''; };
const sha256 = field(/SHA-?256:\s*([0-9A-F:]{95})/i);
const keyAlg = field(/Subject Public Key Algorithm:\s*(.+)/i);
const until = field(/until:\s*(.+)/i);
const owner = field(/Owner:\s*(.+)/i);
const isEC = /\bEC\b|elliptic/i.test(keyAlg), isRSA = /\bRSA\b/i.test(keyAlg);
const sigalg = isRSA ? 'SHA256withRSA' : isEC ? 'SHA256withECDSA' : '';
console.log('key "' + alias + '": ' + (keyAlg || 'unknown type') + (owner ? ' · ' + owner : ''));
if (until) {
  const t = Date.parse(until.replace(/\s+[A-Z]{2,5}\s+(\d{4})$/, ' $1'));       // "Sat Dec 05 22:30:00 UTC 2026" -> parseable
  if (!isNaN(t) && t < Date.parse('2033-10-23T00:00:00Z')) console.log('::warning title=Key is short-lived::This key expires on ' + until + '. Google Play wants keys that stay valid past 22 October 2033. Make a new one with -validity 10000 (README, Part C).');
}

/* 2. sign */
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
fs.rmSync(output, { force: true });
const args = ['-keystore', keystore, '-storepass:env', 'ANDROID_KEYSTORE_PASSWORD'];
if (process.env.ANDROID_KEY_PASSWORD) args.push('-keypass:env', 'ANDROID_KEY_PASSWORD');
if (sigalg) args.push('-sigalg', sigalg);
args.push('-digestalg', 'SHA-256', '-signedjar', output, input, alias);
const sign = run('jarsigner', args);
if (missing(sign)) fail('Java\'s jarsigner was not found. Install a JDK (the workflow does this with setup-java).');
if (sign.status !== 0 || !fs.existsSync(output)) {
  const msg = (sign.stdout || '') + (sign.stderr || '');
  if (/Cannot recover key|password/i.test(msg)) fail('The key password is wrong. If the key has its own password, put it in the ANDROID_KEY_PASSWORD secret; if it is the same as the keystore password, delete that secret (README, Part C).');
  fail('jarsigner failed: ' + msg.split('\n').filter(Boolean).slice(0, 4).join(' | '));
}

/* 3. check the signature we just made */
const check = run('jarsigner', ['-verify', '-certs', output]);
if (check.status !== 0 || !/jar verified/i.test(check.stdout || '')) fail('The signed bundle did not pass jarsigner\'s own check: ' + ((check.stdout || '') + (check.stderr || '')).split('\n').filter(Boolean).slice(0, 4).join(' | '));

const mb = (fs.statSync(output).size / 1048576).toFixed(1);
console.log('signed ' + output + ' (' + mb + ' MB) with ' + (sigalg || 'the default algorithm') + ' and verified it.');
if (sha256) console.log('upload key SHA-256 fingerprint: ' + sha256 + '\n(On the App signing page of Play Console this must match "Upload key certificate", once the first bundle has been uploaded.)');
