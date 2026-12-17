# Tonequad · Play Console answers

These are the answers for the questions Play Console asks under **Policy and programs > App content** (and the few other places
that ask something). Do them in the order of the "Set up your app" list on the app's Dashboard.

The words `YOUR NAME`, `YOUR EMAIL` and `YOUR URL` below are filled in for you by the "Fill in my name and email" button (README, Part B). (placeholder note)

Google changes these forms from time to time. If a question here is worded differently, or a new one appears, answer it from the
facts in "The facts about the app" below, which are always true of this app.

## The facts about the app

- No accounts, no sign-in, nothing to log in to. Every feature works as soon as the app is open.
- Everything is stored on the phone. Nothing is sent to the developer.
- One ad banner at the bottom, from Google AdMob. That is the only use of the internet.
- No microphone, camera, location, contacts, photos, files-and-media or other sensitive permissions.
- No purchases, no subscriptions, no user-generated content shared with others, no chat, no social features.
- Meant for people aged 13 and over.

---

## 1. Privacy policy

URL: `https://aaroncav2.github.io/tonequad/privacy.html` (the page from `docs/privacy.html`, shown by GitHub Pages; README, Part B).

## 2. App access

**All functionality is available without special access.** (There is no login.)

## 3. Ads

"Does your app contain ads?" > **Yes, my app contains ads.**

## 4. Content rating

Start the questionnaire. Email address: `aaroncavanaugh2@outlook.com`. Category: **All other app types** (it is a music maker; it is not a game, a
social app, a news app or a store). Then answer **No** to every question: violence, blood, fear, sexual content, nudity, bad
language, controlled substances, gambling, user-to-user communication, sharing the user's location, and digital purchases.
Expected result: the lowest age rating (Everyone / PEGI 3 / USK 0 or the local equivalent).

## 5. Target audience and content

- Target age groups: tick **13–15**, **16–17** and **18 and over**. Do **not** tick anything under 13: with ads in the app, choosing children's ages would bring in Google's Families policy, which needs child-safe ad settings that this app does not have.
- "Does your app appeal to children?" > **No**. (A music maker can look child-friendly to a reviewer; the store page and screenshots here are written for everyone, not for children.)

## 6. Data safety

"Does your app collect or share any of the required user data types?" > **Yes**.
"Is all of the user data collected by your app encrypted in transit?" > **Yes** (Google's ad library encrypts what it sends; the app itself sends nothing else).
"Do you provide a way for users to request that their data be deleted?" > **No**. There are no accounts, and the developer holds no data; the privacy policy says how to erase what is on the phone and how to reset the advertising ID.

Then declare these data types. They come from Google's own page for the ad library the app uses
(https://developers.google.com/admob/android/next-gen/privacy/play-data-disclosure). **Check it once before you submit; if Google's
list differs from this one, follow Google's.**

| Data type to tick | Collected | Shared | Optional? | Why (tick all three) |
|---|---|---|---|---|
| Location > **Approximate location** | Yes | Yes | Collection is required | Advertising or marketing · Analytics · Fraud prevention, security, and compliance |
| App activity > **App interactions** | Yes | Yes | Collection is required | Advertising or marketing · Analytics · Fraud prevention, security, and compliance |
| App info and performance > **Crash logs** and **Diagnostics** | Yes | Yes | Collection is required | Analytics · Advertising or marketing · Fraud prevention, security, and compliance |
| Device or other IDs > **Device or other IDs** | Yes | Yes | Collection is required | Advertising or marketing · Analytics · Fraud prevention, security, and compliance |

For "Shared": the data goes to Google (the ad company) as a service provider for the ads, but Play's form still wants it counted as
shared, so answer **Yes**. Leave every other data type unticked (personal info, financial info, health, messages, photos and videos,
audio files, files and docs, calendar, contacts and web browsing are not collected).

## 7. Advertising ID

"Does your app use advertising ID?" > **Yes**. Purposes: **Advertising or marketing**, and also **Analytics** and **Fraud prevention, security, and compliance**.
(The kit's build puts the `com.google.android.gms.permission.AD_ID` permission in the app, which is what Google checks against this answer.)

## 8. Other declarations (all "No")

Government app · Financial features · Health apps · News app · COVID-19 contact tracing or status app · Data deletion URL (only for apps with accounts) · Photo and video permissions (the app asks for none).

## 9. Store settings, then pricing

- Category **Music & Audio**, contact email `aaroncavanaugh2@outlook.com` (see `store-listing.md`).
- Countries: all, or choose your own. Price: **Free**.

## 10. Test, then publish

- **Testing > Closed testing**: create a release and upload the `.aab` (README, Part D).
- If your Play developer account is a personal one created after 13 November 2023, Google requires a closed test with **at least 12 testers who stay opted in for 14 days in a row** before you may apply for production access. Organisation accounts and older personal accounts are not asked. Check the Dashboard's "Test your app" box to see which applies to you.
- When the closed test has run its time, apply for production (Dashboard) and create the production release with the same `.aab` file or a newer one.
