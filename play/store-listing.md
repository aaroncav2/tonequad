# Tonequad · Google Play store listing

Copy each field below into Play Console (your app > Grow users > Store presence > Main store listing). The character limits are
Google's; every text here has been counted and fits.

The words `YOUR NAME`, `YOUR EMAIL` and `YOUR URL` below are filled in for you by the "Fill in my name and email" button (README, Part B). (placeholder note)

---

## Main store listing

| Field | Put this |
|---|---|
| App name (30 characters at most) | `Tonequad` |
| Short description (80) | see below |
| Full description (4000) | see below |
| App icon (512 × 512, 32-bit PNG) | `play/assets/icon-512.png` |
| Feature graphic (1024 × 500) | `play/assets/feature-graphic-1024x500.png` |
| Phone screenshots (2 to 8) | the six pictures in `play/screenshots/`, in numbered order. They are 1080 × 2160, which is inside Google's limits (each side 320 to 3840, the long side at most twice the short side). |
| 7-inch and 10-inch tablet screenshots | optional; leave empty. (If you want the app to look its best on tablets, add screenshots from a tablet later.) |

> Check the name early: search Google Play for "Tonequad" before you create the app. Play Console may refuse a title that is too close
> to another app's. If it is a problem, add a word ("Tonequad Studio"), and change `appName` in `capacitor.config.json` and the
> name inside the app to match before you build. (The package name `com.aaroncav2.tonequad` is a different thing: it is checked at
> upload, it must be unique to you, and it can never be changed afterwards.)

**Short description** (80)

```
Four instruments on one clock: orbit, strike pads, loop reel and step sequencer.
```

**Full description** (4000)

```
Tonequad puts four instruments on one clock, so everything you play lines up.

ORBIT
Drop a sound on each zone of a 16 by 16 grid, then steer a ball across it. Where the ball goes decides what you hear. Program the ball's path with times and positions, add filters, and let it run.

STRIKE
Sixteen pads you tap. Each pad can play once, loop or play as an arpeggio, with its own level. One effect (pitch shifter, distortion, filter, phaser and more) and a reverb shape everything Strike plays.

REEL
Eight loop lanes with their own lengths and timings. Paint bars to build an arrangement and run it over the number of bars you choose.

CADENCE
A step sequencer for melodies and rhythms with a voice section that bends pitch, formant and vowel.

ONE CLOCK
One tempo for everything, with tap tempo, a Launch setting that starts loops on the next beat or the next bar, and a button that makes every waiting change take effect together. Loop, In and Out buttons repeat what you just played.

SOUNDS
Bring your own sound files, or start with the built-in sound banks: reggaeton, dembow, baile funk, drum and bass, dubstep, garage, house and trance, each with loops, hits and notes for Orbit. The Samples bar shows every sound in use with its own level, mute, solo, punch and compressor, and the Sample Lab lets you trim, fade and retune a sound.

BUILT FOR YOUR PHONE
It fits your screen: one instrument per tab on a phone, each tab with its own play and stop button, all four together on a tablet or a large screen. Light and dark themes, and a complete Help guide with pictures inside the app. Save a project as a file and send it wherever you like.

WORKS OFFLINE
No account and no sign-in. Tonequad plays and saves everything on your device without the internet. A small ad banner is shown at the bottom (through Google AdMob). Where the law asks, it asks for your choice first, and you can change it any time in Help.

Requires Android 8.0 or later.
```

**Release notes** (first release; 500 characters at most per language)

```
First release.
```

## Store settings

| Field | Put this |
|---|---|
| App or game | **App** |
| Free or paid | **Free** (a free app can never be switched to paid later; you would have to publish a new app) |
| Category | **Music & Audio** |
| Tags | pick up to five that describe music making (Play Console shows the list for the category) |
| Email address | `aaroncavanaugh2@outlook.com` |
| Website | `https://aaroncav2.github.io/tonequad/` |
| Privacy policy | `https://aaroncav2.github.io/tonequad/privacy.html` |

The answers for "App content" (ads, content rating, target audience, Data safety and so on) are in `play-console-answers.md`.
