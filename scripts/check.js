#!/usr/bin/env node
'use strict';
/* Tonequad for Android · check.

   Looks over the kit before you spend a build on it.
     node scripts/check.js              quick look: problems that stop a build are errors, the rest are notes
     node scripts/check.js --release    the strict version the workflow runs before it builds the Google Play bundle:
                                        leftover placeholders and missing or wrong AdMob IDs become errors

   It only reads files. It signs nothing and sends nothing anywhere.                                                     */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const release = process.argv.includes('--release');
let errors = 0, notes = 0;
const ok = m => console.log('  ✓ ' + m);
const note = m => { notes++; console.log('  ! ' + m); };
const bad = m => { errors++; console.log('  ✗ ' + m); };
const strict = m => (release ? bad(m) : note(m));            // a note that would end up on the store page is an error in --release
const file = p => path.join(root, p);
const has = p => fs.existsSync(file(p));
const text = p => fs.readFileSync(file(p), 'utf8');

console.log('Tonequad for Android · check' + (release ? ' (release)' : ''));

/* ---------- Node ---------- */
{
  const major = +process.versions.node.split('.')[0];
  if (major < 24) bad('Node ' + process.versions.node + ' is too old. Capacitor 9 needs Node 24 or newer (the GitHub workflow uses Node 24).');
  else ok('Node ' + process.versions.node);
}

/* ---------- package.json ---------- */
let pkg = {};
try { pkg = JSON.parse(text('package.json')); } catch (e) { bad('package.json cannot be read: ' + e.message); }
if (pkg.version) {
  if (/^\d+\.\d+\.\d+$/.test(pkg.version)) ok('version ' + pkg.version + ' (people see this one; Google Play also needs a version code that goes up every upload, which the workflow sets from the run number)');
  else bad('"version" in package.json must look like 1.0.0 (three whole numbers with dots); it is "' + pkg.version + '".');
}
for (const dep of ['@capacitor/core', '@capacitor/android', '@capacitor/cli', '@capacitor-community/admob', '@capacitor/app', '@capacitor/filesystem', '@capacitor/share']) {
  const v = (pkg.dependencies || {})[dep] || (pkg.devDependencies || {})[dep];
  if (!v) bad(dep + ' is missing from package.json');
  else if (!/^\d+\.\d+\.\d+$/.test(v)) note(dep + ' is "' + v + '", not an exact version, so a build next month may differ from this one.');
}
if (has('package-lock.json')) ok('package-lock.json is there (the workflow installs exactly what it lists)'); else note('package-lock.json is missing. Run "npm install" once and keep the file, so every build uses the same versions.');

/* ---------- capacitor.config.json ---------- */
let cfg = {};
try { cfg = JSON.parse(text('capacitor.config.json')); } catch (e) { bad('capacitor.config.json cannot be read: ' + e.message); }
const javaWords = 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null'.split(' ');
if (!cfg.appId) bad('appId is missing from capacitor.config.json');
else if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(cfg.appId)) bad('appId "' + cfg.appId + '" is not a valid Android package name (lower-case letters, numbers and underscores, in at least two parts separated by dots, like com.yourname.tonequad).');
else if (cfg.appId.split('.').some(s => javaWords.includes(s))) bad('appId "' + cfg.appId + '" has a part that is a reserved Java word (such as "new" or "int"). Choose another.');
else ok('package name ' + cfg.appId + ' (must be exactly what you give Play Console when you create the app, and it can never be changed afterwards)');
if (cfg.webDir !== 'dist/www') bad('webDir in capacitor.config.json must be "dist/www" (prepare.js builds the page there); it is "' + cfg.webDir + '".');
if (!cfg.appName) bad('appName is missing from capacitor.config.json'); else ok('app name "' + cfg.appName + '"');

/* ---------- the page ---------- */
if (!has('www/index.html')) {
  bad('www/index.html is missing. Copy the finished tonequad.html into the www folder and name it index.html.');
} else {
  const html = text('www/index.html');
  const kb = Math.round(html.length / 1024);
  if (kb < 200) bad('www/index.html is only ' + kb + ' KB, which is too small to be Tonequad. Is it the right file?');
  else ok('www/index.html is there (' + kb + ' KB)');
  if (!html.includes('Tonequad')) bad('www/index.html does not mention "Tonequad". It looks like a different or older file.');
  if (/Tonelume/.test(html)) bad('www/index.html still mentions the old name "Tonelume". Use the current tonequad.html.');
  if (/id="tq-native"|id="tq-capacitor"/.test(html)) bad('www/index.html already has the Android parts added (it was copied back from dist/www). Put the plain tonequad.html there; prepare.js adds the Android parts itself.');
  const urls = (html.match(/https?:\/\/[^\s"'<>)`,;\\]+/g) || []).filter(u => !/^https?:\/\/www\.w3\.org\//.test(u));
  if (urls.length) bad('www/index.html contains web addresses (' + Array.from(new Set(urls)).slice(0, 3).join(', ') + '). The page is meant to work fully offline: look at these first.');
  else ok('no web addresses in the page apart from the SVG namespace (only the ad banner will use the network)');
  if (/<script[^>]+src=|<link[^>]+href=["']https?:|<img[^>]+src=["']https?:/i.test(html)) bad('www/index.html loads something from the web (script, stylesheet or image).');
}

/* ---------- the Android shell ---------- */
for (const f of ['scripts/prepare.js', 'scripts/sign-aab.js', 'scripts/decode-secret.js', 'scripts/native/tq-native.js']) {
  if (!has(f)) { bad(f + ' is missing'); continue; }
  try { new vm.Script(text(f).replace(/^#!.*/, ''), { filename: f }); } catch (e) { bad(f + ' has a syntax error: ' + e.message); }
}
if (has('scripts/native/tq-native.js')) {
  const js = text('scripts/native/tq-native.js');
  if (!/\/\*TQ_CONFIG\*\/[\s\S]*?\/\*END\*\//.test(js)) bad('scripts/native/tq-native.js lost its /*TQ_CONFIG*/ … /*END*/ line, so prepare.js cannot set the ad unit.');
  else ok('the Android shell (tq-native.js) is valid JavaScript');
}
if (!has('scripts/native/tq-native.css')) bad('scripts/native/tq-native.css is missing');

/* ---------- AdMob IDs (only when you have set them) ---------- */
{
  const app = (process.env.ADMOB_APP_ID || '').trim(), unit = (process.env.ADMOB_BANNER_ID || '').trim();
  if (!app && !unit) {
    if (release) bad('ADMOB_APP_ID and ADMOB_BANNER_ID are not set. The Google Play bundle would show only Google\'s test ads. Add them as repository Variables (README, Part B).');
    else note('ADMOB_APP_ID and ADMOB_BANNER_ID are not set, so a build will use Google\'s test ads (fine for trying the app, not for Google Play).');
  } else if (!app || !unit) bad('Set both ADMOB_APP_ID and ADMOB_BANNER_ID, or neither.');
  else {
    if (!/^ca-app-pub-\d{16}~\d{10}$/.test(app)) bad('ADMOB_APP_ID should look like ca-app-pub-1234567890123456~1234567890 (with a ~).');
    if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(unit)) bad('ADMOB_BANNER_ID should look like ca-app-pub-1234567890123456/1234567890 (with a /).');
    if (/^ca-app-pub-3940256099942544/.test(app) || /^ca-app-pub-3940256099942544/.test(unit)) (release ? bad : note)('These are Google\'s demo IDs (they start with ca-app-pub-3940256099942544), which only show test ads.');
    else if (/^ca-app-pub-\d{16}~\d{10}$/.test(app) && /^ca-app-pub-\d{16}\/\d{10}$/.test(unit)) {
      if (app.split('~')[0] !== unit.split('/')[0]) bad('The app ID and the banner ID belong to different AdMob accounts (the first long number differs).');
      else ok('AdMob IDs look right');
    }
  }
}

/* ---------- icons ---------- */
const pngInfo = p => {
  const b = fs.readFileSync(file(p));
  if (b.length < 33 || !b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return null;
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: b[25], bytes: b.length };
};
{
  const res = 'resources/android/res';
  const missing = [];
  for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'])
    for (const n of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png', 'ic_launcher_monochrome.png']) if (!has(`${res}/mipmap-${d}/${n}`)) missing.push(`mipmap-${d}/${n}`);
  for (const n of ['mipmap-anydpi-v26/ic_launcher.xml', 'mipmap-anydpi-v26/ic_launcher_round.xml', 'values/ic_launcher_background.xml', 'drawable/splash.png']) if (!has(`${res}/${n}`)) missing.push(n);
  if (missing.length) bad('launcher icon or splash files are missing from resources/android/res: ' + missing.slice(0, 4).join(', ') + (missing.length > 4 ? ' and ' + (missing.length - 4) + ' more' : ''));
  else ok('launcher icons (adaptive, round, themed) and splash screens are all there');
}

/* ---------- Google Play pictures ---------- */
{
  const icon = has('play/assets/icon-512.png') ? pngInfo('play/assets/icon-512.png') : null;
  if (!icon) bad('play/assets/icon-512.png is missing or is not a PNG');
  else if (icon.w !== 512 || icon.h !== 512) bad('play/assets/icon-512.png is ' + icon.w + ' × ' + icon.h + '; Google Play wants exactly 512 × 512.');
  else if (icon.type !== 6 && icon.type !== 2) bad('play/assets/icon-512.png must be a 32-bit PNG with an alpha channel (colour type 6) or 24-bit PNG (colour type 2); it is type ' + icon.type + '.');
  else if (icon.bytes > 1024 * 1024) bad('play/assets/icon-512.png is bigger than 1 MB.');
  else ok('Play icon is 512 × 512 PNG');
  const fg = has('play/assets/feature-graphic-1024x500.png') ? pngInfo('play/assets/feature-graphic-1024x500.png') : null;
  if (!fg) bad('play/assets/feature-graphic-1024x500.png is missing or is not a PNG');
  else if (fg.w !== 1024 || fg.h !== 500) bad('The feature graphic is ' + fg.w + ' × ' + fg.h + '; Google Play wants exactly 1024 × 500.');
  else if (fg.type === 6 || fg.type === 4) bad('The feature graphic must have no alpha channel (24-bit PNG).');
  else ok('feature graphic is 1024 × 500, no alpha');
  const dir = file('play/screenshots');
  const shots = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.png$/i.test(f)).sort() : [];
  if (shots.length < 2) bad('Google Play needs at least 2 phone screenshots in play/screenshots (found ' + shots.length + ').');
  else {
    const wrong = [];
    for (const f of shots) {
      const i = pngInfo('play/screenshots/' + f);
      if (!i) { wrong.push(f + ' (not a PNG)'); continue; }
      const lo = Math.min(i.w, i.h), hi = Math.max(i.w, i.h);
      if (lo < 320 || hi > 3840) wrong.push(f + ' is ' + i.w + ' × ' + i.h + ' (each side must be 320 to 3840)');
      else if (hi > 2 * lo) wrong.push(f + ' is ' + i.w + ' × ' + i.h + ' (the long side may be at most twice the short side)');
      else if (i.type === 6 || i.type === 4) wrong.push(f + ' has an alpha channel (use a 24-bit PNG)');
      else if (i.bytes > 8 * 1024 * 1024) wrong.push(f + ' is bigger than 8 MB');
    }
    if (wrong.length) bad('phone screenshot problems: ' + wrong.join('; '));
    else ok(shots.length + ' phone screenshots, all within Google Play\'s limits');
    if (shots.length > 8) bad('Google Play takes at most 8 phone screenshots.');
  }
}

/* ---------- placeholders you must replace before you publish ---------- */
{
  const files = ['package.json', 'docs/index.html', 'docs/privacy.html', 'play/store-listing.md', 'play/privacy-policy.md', 'play/play-console-answers.md'].filter(has);
  const found = [];
  for (const p of files) {
    const lines = text(p).split(/\r?\n/).filter(l => !/placeholder note/i.test(l));          // lines that explain the placeholders are skipped
    const hits = lines.join('\n').match(/YOUR[ _-](?:FULL[ _-])?(?:NAME|EMAIL|SUPPORT|ADDRESS|URL)\b/g);
    if (hits) found.push(p + ' (' + Array.from(new Set(hits)).join(', ') + ')');
  }
  if (found.length) strict('Replace the placeholders before you publish: ' + found.join('; ') + '.');
  else ok('no YOUR NAME / YOUR EMAIL placeholders left');
}

console.log('\n' + (errors ? 'Check found ' + errors + ' problem' + (errors > 1 ? 's' : '') + ' to fix' : 'Check passed') + (notes ? ', ' + notes + ' note' + (notes > 1 ? 's' : '') : '') + '.');
process.exit(errors ? 1 : 0);
