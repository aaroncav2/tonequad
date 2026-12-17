#!/usr/bin/env node
'use strict';
/* Tonequad for Android · prepare.

     node scripts/prepare.js              the build the workflow does for Google Play
     node scripts/prepare.js --test-ads   the same, but with Google's test ads whatever IDs are set (safe to tap)

   1. Builds dist/www/index.html: the Tonequad page (www/index.html) plus the small Android shell (scripts/native/) and Capacitor's
      runtime. The page in www/ is never changed.
   2. If the Android project exists (android/, made by "npx cap add android"), it patches it: your AdMob app ID, the version, the icons,
      the splash screen and the build memory. Patching twice does no harm, so you can run this as often as you like.

   Settings come from the environment (the workflow fills them from your GitHub "Variables"; all are optional):
     ADMOB_APP_ID      your AdMob app ID, like ca-app-pub-1234567890123456~1234567890
     ADMOB_BANNER_ID   your banner ad unit ID, like ca-app-pub-1234567890123456/1234567890
                       Set both or neither. With neither, Google's test ads are used.
     TQ_VERSION_CODE   the number Google Play counts versions by (it must go up with every upload; the workflow uses the run number)
     TQ_VERSION_NAME   the version people see, like 1.0.3 (default: "version" in package.json)                                      */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const P = (...a) => path.join(root, ...a);
const args = process.argv.slice(2);
const forceTest = args.includes('--test-ads');
const fail = m => { console.error('::error title=prepare::' + m); process.exit(1); };
const say = m => console.log('  ' + m);
const read = f => fs.readFileSync(f, 'utf8');

/* Google's own demo IDs: they only ever serve test ads, so tapping them is always allowed */
const TEST = { app: 'ca-app-pub-3940256099942544~3347511713', banner: 'ca-app-pub-3940256099942544/9214589741' };
const APP_RE = /^ca-app-pub-\d{16}~\d{10}$/;
const UNIT_RE = /^ca-app-pub-\d{16}\/\d{10}$/;

function adIds() {
  const app = (process.env.ADMOB_APP_ID || '').trim(), banner = (process.env.ADMOB_BANNER_ID || '').trim();
  if (forceTest) return { app: TEST.app, banner: TEST.banner, test: true, why: '--test-ads' };
  if (!app && !banner) return { app: TEST.app, banner: TEST.banner, test: true, why: 'ADMOB_APP_ID and ADMOB_BANNER_ID are not set yet' };
  if (!app || !banner) fail('Set both ADMOB_APP_ID and ADMOB_BANNER_ID (repository Settings > Secrets and variables > Actions > Variables), or neither.');
  if (!APP_RE.test(app)) fail('ADMOB_APP_ID should look like ca-app-pub-1234567890123456~1234567890 (with a ~). Is it the ad unit ID, which has a / ?');
  if (!UNIT_RE.test(banner)) fail('ADMOB_BANNER_ID should look like ca-app-pub-1234567890123456/1234567890 (with a /). Is it the app ID, which has a ~ ?');
  if (app.split('~')[0] !== banner.split('/')[0]) fail('The app ID and the banner ID belong to different AdMob accounts (the first long number differs).');
  return { app, banner, test: false, why: 'your AdMob IDs' };
}

function version() {
  const code = (process.env.TQ_VERSION_CODE || '1').trim();
  if (!/^[1-9][0-9]{0,8}$/.test(code)) fail('TQ_VERSION_CODE must be a whole number such as 7, not "' + code + '"');
  let name = (process.env.TQ_VERSION_NAME || '').trim();
  if (!name) name = JSON.parse(read(P('package.json'))).version || '1.0.0';
  if (!/^[0-9A-Za-z.+-]{1,30}$/.test(name)) fail('TQ_VERSION_NAME may only use letters, numbers and . + - : "' + name + '"');
  return { code, name };
}

/* ---------- 1. the page ---------- */
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}

function buildWeb(ids) {
  const src = P('www', 'index.html');
  if (!fs.existsSync(src)) fail('www/index.html is missing. Put the Tonequad page there.');
  let html = read(src);
  /* a page that was prepared before (someone copied dist/www back into www) is cleaned first, so nothing is added twice */
  html = html.replace(/<style id="tq-native-css">[\s\S]*?<\/style>\s*/g, '')
    .replace(/<script id="tq-capacitor">[\s\S]*?<\/script>\s*/g, '')
    .replace(/<script id="tq-native">[\s\S]*?<\/script>\s*/g, '');
  const headAt = html.indexOf('</head>'), bodyAt = html.lastIndexOf('</body>');
  if (headAt < 0 || bodyAt < 0) fail('www/index.html has no </head> or </body>. Is it the Tonequad page?');

  const runtimeFile = P('node_modules', '@capacitor', 'core', 'dist', 'capacitor.js');
  if (!fs.existsSync(runtimeFile)) fail('node_modules/@capacitor/core is not installed. Run "npm ci" first.');
  const runtime = read(runtimeFile).replace(/\/\/# sourceMappingURL=.*$/m, '').trim();
  const css = read(P('scripts', 'native', 'tq-native.css')).trim();
  let js = read(P('scripts', 'native', 'tq-native.js')).trim();
  const cfg = JSON.stringify({ bannerId: ids.banner, testAds: ids.test });
  if (!/\/\*TQ_CONFIG\*\/[\s\S]*?\/\*END\*\//.test(js)) fail('scripts/native/tq-native.js lost its /*TQ_CONFIG*/ line.');
  js = js.replace(/\/\*TQ_CONFIG\*\/[\s\S]*?\/\*END\*\//, () => '/*TQ_CONFIG*/' + cfg + '/*END*/');
  if (/<\/script/i.test(runtime + js)) fail('A script to be added contains "</script", which would end it early.');

  html = html.slice(0, headAt) + '<style id="tq-native-css">\n' + css + '\n</style>\n' + html.slice(headAt, bodyAt)
    + '<script id="tq-capacitor">\n' + runtime + '\n</script>\n<script id="tq-native">\n' + js + '\n</script>\n' + html.slice(bodyAt);

  const out = P('dist', 'www');
  fs.rmSync(out, { recursive: true, force: true });
  copyDir(P('www'), out);                                          // anything else in www/ comes along
  fs.writeFileSync(path.join(out, 'index.html'), html);
  say('page: dist/www/index.html (' + Math.round(html.length / 1024) + ' KB) with the Android shell added');
}

/* ---------- 2. the Android project ---------- */
function edit(file, fn, what) {
  if (!fs.existsSync(file)) fail('Expected ' + path.relative(root, file) + ' in the Android project, but it is not there. Delete the android folder and run "npx cap add android" again.');
  const before = read(file), after = fn(before);
  if (after !== before) { fs.writeFileSync(file, after); say('patched ' + what); }
}
const replaceOnce = (text, re, to, what) => { if (!re.test(text)) fail('Could not find ' + what + ' in the generated Android project. Capacitor may have changed its template.'); return text.replace(re, () => to); };

function patchAndroid(ids, ver) {
  const A = P('android');
  if (!fs.existsSync(A)) { say('android/ is not made yet: run "npx cap add android", then run this again to patch it'); return; }
  const main = path.join(A, 'app', 'src', 'main');

  edit(path.join(main, 'AndroidManifest.xml'), xml => {
    if (!xml.includes('com.google.android.gms.ads.APPLICATION_ID')) {
      xml = replaceOnce(xml, /<\/application>/, '    <meta-data\n            android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="@string/admob_app_id" />\n    </application>', '</application> in AndroidManifest.xml');
    }
    const want = ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', 'com.google.android.gms.permission.AD_ID'];
    for (const perm of want) {
      if (xml.includes('"' + perm + '"')) continue;
      xml = replaceOnce(xml, /<\/manifest>/, '    <uses-permission android:name="' + perm + '" />\n</manifest>', '</manifest> in AndroidManifest.xml');
    }
    return xml;
  }, 'AndroidManifest.xml (AdMob app ID entry and permissions)');

  edit(path.join(main, 'res', 'values', 'strings.xml'), xml => {
    const tag = '<string name="admob_app_id">' + ids.app + '</string>';
    return /<string name="admob_app_id">[^<]*<\/string>/.test(xml)
      ? xml.replace(/<string name="admob_app_id">[^<]*<\/string>/, () => tag)
      : replaceOnce(xml, /<\/resources>/, '    ' + tag + '\n</resources>', '</resources> in strings.xml');
  }, 'strings.xml (AdMob app ID: ' + (ids.test ? 'Google test ID' : 'yours') + ')');

  /* icons, adaptive icon, splash screens: the kit's pictures replace the generated ones */
  const pics = P('resources', 'android', 'res');
  if (fs.existsSync(pics)) { copyDir(pics, path.join(main, 'res')); say('icons and splash screens copied from resources/android/res'); }

  edit(path.join(main, 'res', 'values', 'styles.xml'), xml => xml.replace(/(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)([\s\S]*?)(<\/style>)/, (m, open, inner, close) =>
    inner.includes('windowSplashScreenBackground') ? m
      : open + inner.replace(/\s*$/, '') + '\n        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>\n    ' + close), 'styles.xml (splash background colour)');

  edit(path.join(A, 'gradle.properties'), t => /^org\.gradle\.jvmargs=.*$/m.test(t)
    ? t.replace(/^org\.gradle\.jvmargs=.*$/m, 'org.gradle.jvmargs=-Xmx3g -Dfile.encoding=UTF-8')
    : t.replace(/\s*$/, '\n') + 'org.gradle.jvmargs=-Xmx3g -Dfile.encoding=UTF-8\n', 'gradle.properties (build memory)');

  /* The release build is left un-minified on purpose. Capacitor's newer template turns R8 (the code shrinker) on for release, but
     the Java side of this app is tiny (the page is the app), the plugins are found by reflection, and a shrunk release could then
     behave differently from the test app you installed and tried. With it off, the bundle runs the same code as the test app. */
  edit(path.join(A, 'app', 'build.gradle'), g => {
    g = replaceOnce(g, /versionCode\s+\d+/, 'versionCode ' + ver.code, 'versionCode in app/build.gradle');
    g = replaceOnce(g, /versionName\s+"[^"]*"/, 'versionName "' + ver.name + '"', 'versionName in app/build.gradle');
    return g.replace(/minifyEnabled\s+true/g, 'minifyEnabled false');
  }, 'app/build.gradle (version ' + ver.name + ', code ' + ver.code + ', code shrinking off)');
}

/* ---------- go ---------- */
const ids = adIds(), ver = version();
console.log('Tonequad prepare');
say('ads: ' + (ids.test ? 'GOOGLE TEST ADS (' + ids.why + ')' : 'YOUR REAL ADS') + ' · version ' + ver.name + ' (code ' + ver.code + ')');
buildWeb(ids);
patchAndroid(ids, ver);
console.log('Done.');
