/* Tonequad · Android shell.  scripts/prepare.js adds this to the page when it builds the app; in a normal browser it does nothing at all.
   What it does, inside the app's own WebView:
     1. shows one AdMob banner at the bottom (after asking for consent where the law needs it) and keeps the app clear of it;
     2. saves a file through the Android share sheet if the page asks to download one, because a WebView cannot download files;
     3. makes the Back button close a dialog, shrink an enlarged panel, close Sounds, and only then minimise the app;
     4. small things: the status-bar icons follow the light/dark theme, the screen stays on, "Open folder…" is hidden (Android has no
        folder picker), and an "Ad privacy options" button appears in Help when the consent rules require one.
   The ad unit comes from the line below. prepare.js swaps in your real one; as shipped it is Google's test banner, which is always safe to tap. */
(function () {
  'use strict';
  var CAP = window.Capacitor;
  if (!CAP || typeof CAP.isNativePlatform !== 'function' || !CAP.isNativePlatform()) return;     // a browser: leave the page alone

  var CFG = /*TQ_CONFIG*/{"bannerId":"ca-app-pub-3940256099942544/9214589741","testAds":true}/*END*/;
  var root = document.documentElement;
  root.classList.add('tq-native');

  var noop = function () {};
  var log = function () { try { console.log.apply(console, ['[tonequad-native]'].concat([].slice.call(arguments))); } catch (e) { /* ignore */ } };
  var plugins = {};
  function plug(name) {
    if (!(name in plugins)) { try { plugins[name] = CAP.registerPlugin(name); } catch (e) { plugins[name] = null; } }
    return plugins[name];
  }
  function call(p, method, arg) {                     // a plugin call that never throws and never leaves an unhandled rejection
    try { var r = p && p[method] ? p[method](arg) : null; return r && r.then ? r.then(function (v) { return v; }, function (e) { log(method, 'failed:', e && e.message || e); return null; }) : Promise.resolve(r); }
    catch (e) { log(method, 'threw:', e && e.message || e); return Promise.resolve(null); }
  }
  function layoutChanged() { try { window.dispatchEvent(new Event('resize')); } catch (e) { /* ignore */ } }

  /* ---------- 1. the ad banner ---------- */
  var privacyRequired = false;
  function setAdHeight(h) {
    h = Math.max(0, Math.round(+h || 0));
    root.style.setProperty('--tq-ad', h + 'px');
    root.classList.toggle('tq-ad', h > 0);
    layoutChanged();
  }
  async function startAds() {
    var AdMob = plug('AdMob');
    if (!AdMob) return;
    try {
      var info = await AdMob.requestConsentInfo();
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      privacyRequired = !!info && info.privacyOptionsRequirementStatus === 'REQUIRED';
      addPrivacyButton();
      if (!info || !info.canRequestAds) { log('no ads: consent not given'); return; }
      await AdMob.initialize();
      await AdMob.addListener('bannerAdSizeChanged', function (s) { setAdHeight(s && s.height); });
      await AdMob.addListener('bannerAdFailedToLoad', function (e) { log('banner failed:', e && (e.message || e.code)); setAdHeight(0); });
      await AdMob.showBanner({ adId: CFG.bannerId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 });
    } catch (e) {
      log('ads are off:', e && e.message || e);
      setAdHeight(0);
    }
  }
  /* the consent rules (EEA, UK) say people must be able to change their choice later: a button in Help */
  function addPrivacyButton() {
    if (!privacyRequired) return;
    var toc = document.querySelector('.help-toc');
    if (!toc || toc.querySelector('[data-tq="privacy"]')) return;
    var b = document.createElement('button');
    b.className = 'help-link'; b.setAttribute('data-tq', 'privacy'); b.textContent = 'Ad privacy options';
    b.addEventListener('click', function () { call(plug('AdMob'), 'showPrivacyOptionsForm'); });
    toc.appendChild(b);
  }

  /* ---------- 2. saving files ---------- */
  function toBase64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { rej(r.error || new Error('could not read the file')); };
      r.readAsDataURL(blob);
    });
  }
  async function nativeSave(blob, name) {
    var FS = plug('Filesystem'), SH = plug('Share');
    if (!FS || !SH) throw new Error('saving is not available in this app');
    var safe = String(name || 'tonequad.json').replace(/[^\w.\- ]+/g, '_').slice(0, 80) || 'tonequad.json';
    var w = await FS.writeFile({ path: 'tonequad-share/' + safe, data: await toBase64(blob), directory: 'CACHE', recursive: true });
    await SH.share({ title: safe, text: safe, url: w.uri, dialogTitle: 'Save or send ' + safe });
  }
  function patchDownload() {
    if (!window.Q) return;
    Q.download = function (blob, name) {
      nativeSave(blob, name).catch(function (e) {
        var m = String(e && e.message || e || '');
        if (/cancel/i.test(m)) return;                                   // the person closed the share sheet
        log('save failed:', m);
        try { if (Q.toast) Q.toast('Could not save the file: ' + m, { ms: 6000 }); } catch (x) { /* ignore */ }
      });
    };
  }

  /* ---------- 3. the Back button ---------- */
  function onBack() {
    var dlg = document.querySelector('dialog[open]');
    if (dlg) {
      var x = dlg.querySelector('button[aria-label="Close dialog"]');
      if (x) x.click(); else { try { dlg.close(); } catch (e) { /* ignore */ } }
      return;
    }
    if (window.matchMedia('(max-width: 899px)').matches && document.body.classList.contains('picker-open')) {
      var pk = document.querySelector('.picker .pk-close');          // the X in the corner of Sounds
      if (pk) { pk.click(); return; }
    }
    var f = document.querySelector('.quad.focused .q-focus');
    if (f) { f.click(); return; }
    call(plug('App'), 'minimizeApp');
  }

  /* ---------- 4. small things ---------- */
  function syncBars() {
    call(plug('SystemBars'), 'setStyle', { style: root.getAttribute('data-theme') === 'dark' ? 'DARK' : 'LIGHT' });
  }
  var lock = null;
  function keepAwake() {
    try {
      if (lock || !navigator.wakeLock || document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }, function () { lock = null; });
    } catch (e) { lock = null; }
  }
  function hideFolderButtons() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      if (bs[i].textContent.trim() === 'Open folder…' && !bs[i].hidden) { bs[i].hidden = true; bs[i].style.display = 'none'; }
    }
  }
  var tidy = 0;
  function scheduleTidy() { if (!tidy) tidy = setTimeout(function () { tidy = 0; hideFolderButtons(); addPrivacyButton(); }, 200); }

  /* ---------- start ---------- */
  function whenApp(cb, n) {
    if ((window.Q && typeof Q.download === 'function' && document.querySelector('.top')) || (n || 0) > 200) return cb();
    setTimeout(function () { whenApp(cb, (n || 0) + 1); }, 50);
  }
  whenApp(function () {
    patchDownload();
    hideFolderButtons();
    syncBars();
    new MutationObserver(syncBars).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    new MutationObserver(scheduleTidy).observe(document.body, { childList: true, subtree: true });
  });
  var App = plug('App');                                 // the Back button is hooked at once, so it never closes the app by surprise
  if (App && App.addListener) { try { App.addListener('backButton', onBack); } catch (e) { log('back button not hooked:', e && e.message || e); } }
  document.addEventListener('visibilitychange', keepAwake);
  keepAwake();
  setTimeout(startAds, 400);
})();
