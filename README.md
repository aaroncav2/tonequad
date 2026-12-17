# Tonequad for Android

This folder turns the finished Tonequad page (`www/index.html`) into an Android app and puts it on Google Play.
It does the building and signing on GitHub's computers, so you do not need Android Studio or an Android toolchain on yours.
The app shows one Google AdMob banner at the bottom, after asking for consent where the law asks for it.

**You do five things, once:**

1. **Try it first** (Part A): put this folder in a GitHub repository, fill in your name, press **Run workflow**, install the test app on your phone.
2. **AdMob** (Part B): create the app and one banner ad unit, set up the consent message, save the two IDs in GitHub.
3. **Signing key** (Part C): make the upload key, save it and its password as secrets, build the signed bundle.
4. **Google Play** (Part D): create the app, copy in the store texts and answers, upload the bundle to a closed test.
5. **Test it on a phone** (Part E), then ask Google for production.

Time: about two hours the first time, then Google's review (hours to a few days). Every later update is one button.

What each part of the folder is for:

| Path | What it is |
|---|---|
| `www/index.html` | The whole Tonequad app: one page. Replace it to ship a new version. |
| `scripts/native/` | The small Android shell that is added to the page when the app is built: the ad banner (and keeping the app clear of it), saving files through Android's share sheet, the Back button, status-bar colours. In a normal browser it does nothing. |
| `scripts/prepare.js` | Builds the page for Android and sets up the Android project (your AdMob ID, version, icons, splash screen). |
| `scripts/sign-aab.js`, `scripts/decode-secret.js` | Sign the bundle with your upload key; turn a saved secret back into a file. |
| `scripts/check.js`, `scripts/fill-in.js` | Look the kit over in plain words before a build; put your name and email in the pages. |
| `capacitor.config.json`, `package.json`, `package-lock.json` | The settings: app name, package name `com.aaroncav2.tonequad`, version, and the exact versions of every tool. |
| `resources/` | The launcher icon (round, square and themed), the splash screens. |
| `.github/workflows/` | `details.yml` ("Fill in my name and email") and `android.yml` ("Android build"). |
| `docs/` | The support page and the privacy policy, to be shown on GitHub Pages. |
| `play/` | The store texts, the answers to Play Console's forms, the privacy text, the icon, the feature graphic and six phone screenshots. |

The Android project itself is **not** in the kit. The workflow makes a fresh one every time (`npx cap add android`) and then fits it
to Tonequad, so there is nothing to keep up to date by hand.

---

## Part A. Put it on GitHub and try it (no accounts needed yet)

### A1. Make a repository

Make a new repository (for example `tonequad-android`; a **public** one is free for building and for web pages). Unzip this kit and upload its **contents**
(not the zip, and keep the hidden `.github` folder) with "Add file > Upload files", or with git:

```
git init -b main && git add -A && git commit -m "Tonequad Android kit" && git remote add origin https://github.com/YOU/tonequad-android.git && git push -u origin main
```

This kit and the Mac kit each have their own `.github` and `docs` folders, so give each its own repository.

### A2. Fill in your name and email

Actions tab > **Fill in my name and email** > **Run workflow** > type your full legal name (as it is on your Google Play developer
account) and a support email address (it will be public on the support and privacy pages) > Run workflow. It puts your details into
the two web pages, the store texts and the Play Console answers, and saves that as one commit. (If you also keep a copy on your own
computer, pull that commit before you change anything else.)

### A3. Turn on the web pages

Settings > **Pages** > Build and deployment > Source: **Deploy from a branch** > Branch: `main`, folder `/docs` > Save.
After a few minutes you have:

- the support page at `https://YOUR-GITHUB-NAME.github.io/YOUR-REPOSITORY/`
- the privacy policy at `https://YOUR-GITHUB-NAME.github.io/YOUR-REPOSITORY/privacy.html`

Google Play needs the second one (Part D).

### A4. Build a test app and put it on your phone

Actions tab > **Android build** > **Run workflow** > build: **test** > Run workflow. About ten minutes later the run is green; open it
and under **Artifacts** download `Tonequad-test-app` (a zip with one `.apk` inside). Unzip it, copy the `.apk` to your phone (a cable, Drive, email to yourself)
and tap it. Android asks you to allow installs from that app (once); Google Play Protect may say it has not seen the app, which is
true: choose **Install anyway**.

The test app shows **Google's own test ads** (they say "Test Ad" and are always safe to tap). It needs no secrets and no AdMob account, so you can
check the whole app on a real phone before doing anything else. Part E has a ten-minute checklist.

Two things to know about the test app:

- Every test build is signed with a one-time key, so before you install a **newer** test app, **uninstall the old one** first (Android says "App not installed" otherwise). The same goes for the Google Play version: the test app and the store app have the same package name but different keys, so they cannot be installed over each other. Use **Save JSON** first if you want to keep a project.
- It is not what you upload to Google Play. That is the `release` build in Part C.

---

## Part B. AdMob (once)

You need an AdMob account ([admob.google.com](https://admob.google.com)). If you already made one for your other apps, use it.

### B1. Add the app and a banner ad unit

Apps > **Add app** > **Android** > "Is the app listed on a supported app store?" > **No** (you link it to Google Play after it is published) > name `Tonequad`.
Then, for that app, **Ad units** > **Add ad unit** > **Banner** > name `Tonequad banner`. AdMob shows two IDs:

- the **App ID**, with a `~` in it: `ca-app-pub-1234567890123456~1234567890`
- the **Ad unit ID**, with a `/` in it: `ca-app-pub-1234567890123456/1234567890`

### B2. Make the consent message

AdMob > **Privacy & messaging** > **European regulations** (some versions of the page call it GDPR) > create a message and publish it to the app. The app asks Google's consent
system for it at the first start. **Without a published message nobody in Europe or the UK will see ads**, because Tonequad shows an ad only after the system says it is allowed.
(Optional: the same page has a message for US state laws. Also optional: AdMob's "Test devices" page lets you add your own phone so that your real ad unit shows test ads on it.)

### B3. Save the two IDs in GitHub

Settings > Secrets and variables > Actions > **Variables** tab > **New repository variable**, twice:

| Variable name | Value |
|---|---|
| `ADMOB_APP_ID` | the App ID (with the `~`) |
| `ADMOB_BANNER_ID` | the Ad unit ID (with the `/`) |

These are not secret (they are inside every app that shows the ads), which is why they are variables. The workflow stops with a plain message if they are
swapped or from different accounts.

A new ad unit can take a few hours, sometimes a day, before it fills with real ads. Until then the app shows no banner and uses the whole screen.

**Keeping fingers off the ad.** The app leaves a small empty strip (about 24 px on a phone) at the very bottom of every screen, on top of the banner's own height. Nothing you play with (pads, loops, steps, the Samples bar, the Sounds panel's Assign button) sits in that strip, so a slip while playing does not hit the ad. Pop-ups and messages stop above the banner too.
**Do not tap real ads yourself**: AdMob treats a publisher's own taps as invalid activity and can limit the account. For your own testing use the test app (Part A) or AdMob's Test devices.

---

## Part C. The signing key and the signed bundle

Google Play wants every update signed with the same **upload key**. Google then re-signs the app with its own key before people get it (Play App Signing); you only ever look after the upload key.

### C1. Make the key (or reuse the one from your other apps)

You can use the same upload key for every one of your apps. If you already have a keystore file, its password and its key name from the other apps, skip to C2.

If not: on any computer with Java installed (a JDK; or use Android Studio's *Build > Generate Signed App Bundle > Create new…*, which makes the same file):

```
keytool -genkeypair -v -keystore tonequad-upload.jks -alias tonequad -keyalg RSA -keysize 2048 -validity 10000
```

It asks for a keystore password (twice: keep it), then your name and country, and finally a key password (press Return to use the same one). The `-validity 10000` makes the key last 27 years; Google requires it to last past October 2033.
**Back up the `.jks` file and the password somewhere safe (not in the repository).** If you ever lose them, the **App signing** page of Play Console (Test and release > Setup, or use the search box) has *Request upload key reset*, which gets you a new upload key, but it takes days.

### C2. Save the key in GitHub as secrets

Settings > Secrets and variables > Actions > **Secrets** tab > **New repository secret**:

| Secret name | What goes in it |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | the `.jks` file, turned into text (see below) |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
| `ANDROID_KEY_ALIAS` | the key name (`tonequad` above) |
| `ANDROID_KEY_PASSWORD` | **only** if the key has a different password from the keystore. Normally leave this secret out. |

**Turning a file into text** (the result is one long line; paste it into the secret box):

| Your computer | Command |
|---|---|
| Mac | `base64 -i tonequad-upload.jks \| tr -d '\n' \| pbcopy` (copies it) |
| Linux / Git Bash | `base64 -w0 tonequad-upload.jks` (print it, then copy) |
| Windows PowerShell | `[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\tonequad-upload.jks")) \| Set-Clipboard` |

### C3. Build the signed bundle

Actions tab > **Android build** > **Run workflow** > build: **release** > Run workflow. It first checks the kit and your secrets (and says in plain
words which one is missing or wrong), builds, signs, and keeps `Tonequad-1.0.0-N.aab` under **Artifacts** (`Tonequad-Google-Play-bundle`; the zip holds the `.aab`).
The log ends with the **SHA-256 fingerprint** of your upload key: after the first upload, the **App signing** page of Play Console shows the same fingerprint as *Upload key certificate*.

`N` is the **version code**: the run number of the workflow. Google Play needs a higher number on every upload, and this gives one by itself.

---

## Part D. Google Play

You need a Google Play developer account. Everything below is at [play.google.com/console](https://play.google.com/console). Google rearranges the menus now and then; the names here are the ones at the time of writing.

### D1. Create the app

**Create app** > name `Tonequad` > default language English (United States) > **App** > **Free** > tick the two declarations > Create.
The package name is fixed by the first bundle you upload: `com.aaroncav2.tonequad` (it must be the one in `capacitor.config.json`, and it can never be changed afterwards).

### D2. The store page and the forms

- **Grow users > Store presence > Main store listing**: copy the texts from `play/store-listing.md` and upload the pictures from `play/assets/` (icon, feature graphic) and `play/screenshots/` (six phone screenshots).
- **Policy and programs > App content**: answer every form from `play/play-console-answers.md` (privacy policy address, ads, content rating, target audience, **Data safety**, advertising ID and the rest). That file also says what is true of the app, so you can answer any new question Google adds.

### D3. Upload to a closed test

**Test and release > Testing > Closed testing** > create a track (or use the default one) > **Create new release** > upload the `.aab` from Part C > Play asks you to join **Play App Signing**: accept
(it is the only choice for new apps) > release notes (`First release.`) > Next > Save > **Send changes for review**. Then on the **Testers** tab make an email list, add the testers' Google accounts, and send them the opt-in link.

If your developer account is a personal one created after 13 November 2023, Google will not let you apply for production until **at least 12 testers have stayed opted in to a closed test for 14 days in a row**. Older personal accounts and organisation accounts are not asked. The Dashboard says which applies to you.
When the time is up, **Dashboard > Apply for production**, and create a production release from the same `.aab` file or a newer one.

---

## Part E. Test it on a phone before Google (and your testers) do

This kit was written and checked on a Linux computer. Here is exactly what that did and did not cover:

| Checked here | Not possible here |
|---|---|
| The whole app page, in a real browser, every feature | **Running the Gradle build** (the workspace used here cannot reach Google's and Maven's download servers). The first test build on GitHub is the real test. |
| The Android shell (`scripts/native`), 45 checks, in a real browser with the real Capacitor runtime and a pretend phone: banner space on the screen, dialogs and Sounds staying clear of it, Back button, saving a file, status-bar colours, consent steps, failures | **Real ads and real consent forms** (they only exist on a phone with a real AdMob account), and the share sheet, Back button and touch on a real phone |
| The build-prep script on a freshly made Android project: manifest, AdMob ID, version, icons, splash, build memory, run twice, wrong IDs | Signing inside the workflow, Google Play's upload check, and Google's review |
| The signing script with RSA and EC keys, wrong passwords, a wrong key name and a tampered bundle; both workflows with a GitHub Actions checker; the check and fill-in scripts | Sound quality and delay on real phones (they differ a lot from phone to phone) |

So the one real test is on a real phone. After Part A4 (and again with the Play version), spend ten minutes on this checklist:

1. It opens, with no blank page; the dark or light theme looks right; nothing is hidden under the status bar, the gesture bar or the ad banner.
2. **Sound banks** > House > Load > tap a pad: you hear it. (Check the media volume.)
3. **Sounds > Add files…** shows Android's file chooser and the sounds you pick appear. (**Open folder…** is hidden on Android on purpose.)
4. The song button under the logo opens **Songs**: name the song, press **Save**, close the window, open Songs again and press **Open**. The song comes back (songs stay inside the app).
5. Press **Back**: it closes a window, then an enlarged panel, then Sounds; with nothing open it sends the app to the background.
6. Close the app completely and open it again: the project and sounds are still there.
7. Turn the phone sideways: the layout adapts (try Sounds too: the grid and the files sit side by side). On a tablet you see all four instruments together.
8. A banner appears at the bottom (a labelled test ad in the test app). In Europe or the UK the consent message comes first, and **Help > Ad privacy options** reopens it.
9. **Help** opens the guide.

If 2 does not make sound, try another phone before suspecting the app: a Bluetooth speaker or the silent switch of a case can hide it.

---

## Part F. Later updates

1. Put the new `tonequad.html` into `www/index.html` (keep the name; do not copy anything from `dist`).
2. In `package.json` raise `"version"` (for example `1.0.0` to `1.1.0`). Google Play shows this number to people.
3. Run **Android build** > **release**. The version code goes up by itself.
4. In Play Console open the track (closed test, or Production), **Create new release**, upload the new `.aab`, write what is new, and send it for review.

Google raises the lowest Android version an app must target about once a year, and Play Console refuses an upload that is behind. This kit targets Android 17 (API 37), the level Capacitor 9 uses.
When a refusal comes, update Capacitor: on any computer with Node 24, run `npm install @capacitor/core@latest @capacitor/android@latest @capacitor/app@latest @capacitor/filesystem@latest @capacitor/share@latest @capacitor-community/admob@latest --save-exact`
and `npm install @capacitor/cli@latest --save-dev --save-exact`, commit `package.json` and `package-lock.json`, and build again.
If the build then stops with "Could not find … in the generated Android project", Capacitor changed its project template: send me the log.

**Starting a new repository for the same app:** the run number starts again at 1, but Google Play remembers the highest version code it has seen. Save a repository variable `VERSION_CODE_OFFSET` (for example `200`): it is added to the run number.

---

## If something goes wrong

| What you see | What to do |
|---|---|
| "The secret … is not set" | Add it under Settings > Secrets and variables > Actions (secrets for the keystore, **variables** for the AdMob IDs). The name must match exactly (capital letters and underscores). |
| "… does not decode to a keystore file" / "is not base64 text" | The secret holds a file name or path instead of the file's text. Redo "Turning a file into text" and paste the whole line. |
| "The keystore password is wrong" / "There is no key called …" / "The key password is wrong" | `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` must match the keystore. The message lists the names that are inside it. To see them yourself: `keytool -list -keystore tonequad-upload.jks`. |
| "ADMOB_APP_ID should look like …" / "different AdMob accounts" | The two IDs are swapped or from different accounts. The App ID has a `~`, the Ad unit ID has a `/` (Part B). |
| "Replace the placeholders before you publish" | Run **Fill in my name and email** (A2). |
| "Could not find … in the generated Android project" | Capacitor changed its template. See "Later updates" above. |
| Gradle stops in the middle ("Could not resolve …", "License … not accepted") | Run it again first (a download can fail). If it repeats, send me the first red line of the log. |
| Play: "Version code N has already been used" | Use the `VERSION_CODE_OFFSET` variable (Part F) to jump ahead. |
| Play: "You uploaded an APK or Android App Bundle that is signed with a different key" | The keystore is not the one Play knows as your upload key. Use the original, or ask for an upload key reset (C1). |
| Play: the Advertising ID or "contains ads" declaration does not match the app | Redo items 3 and 7 of `play/play-console-answers.md`. The app has the ad permission and shows ads, so both must say Yes. |
| The app has no banner | Normal for the first hours of a new ad unit, with no internet, or when someone refuses the consent message. In the test app a banner should appear within a minute; if not, send me what the screen shows. |
| The test app will not install ("App not installed") | Uninstall the old Tonequad (test or store version) first (A4). |
| Reviewer says the app is only a website | Tonequad is a complete instrument that runs offline with no web content (the page is inside the app); say that and point to the Help button's guide. |

---

## Good to know

- **Money:** nothing beyond the Google Play developer account you already have. AdMob is free, and public repositories build on GitHub's computers for free. The app is free in the store; the banner is what earns, and earnings are not guaranteed.
- **Privacy:** the app keeps sounds and projects on the phone. Google's ad code collects the data listed in `docs/privacy.html` and `play/play-console-answers.md`; those two files and the app's behaviour must stay in step. If you ever remove the ads, remove the AdMob plugin, the AD_ID permission and those texts together, and answer the Data safety form again.
- **Where your users' data is:** inside the app's private storage on the phone. A store update keeps it; uninstalling erases it.
- **Edge-to-edge:** Android 15 and newer draw apps under the status and gesture bars. The shell keeps the app clear of them and of the banner with `env(safe-area-inset-*)`, so nothing needs setting.
- **Same code in the test app and the bundle:** the release build is not run through R8, the code shrinker that Capacitor's newer template switches on. The Java part of the app is tiny (the page is the app), and the plugins are found by reflection, which shrinking can break only in the release. `scripts/prepare.js` turns it off, so what you try in the test app is what Google Play gets.
- **Package versions:** `package-lock.json` pins every tool. The workflow uses `npm ci`, so a build next month is made with the same tools as this one.
- **Licences:** Capacitor and its plugins are MIT-licensed. Google's Mobile Ads SDK and consent SDK are used under Google's own terms. Tonequad's own sounds are made by the app itself.
- **Checking the kit again:** on any computer with Node 24, `node scripts/check.js` reads the kit and says what is wrong in plain words; `node scripts/check.js --release` is the strict version the workflow runs for the Google Play bundle.
