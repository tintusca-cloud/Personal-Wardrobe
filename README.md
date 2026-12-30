# WARDROBE — your private digital wardrobe

An app that lives on your iPhone home screen. Your clothes, photos, outfits and trips are stored **only on your phone**. There is no server, no account, no subscription and no tracking. Once installed it works without internet.

---

## Part 1 — Put the app online (free, one time, ~15 minutes)

GitHub Pages hosts the *app itself* (just its code). **Your clothes never go there.**

> Note: GitHub Pages is free for **public** repositories. That makes the app's code public, but it contains none of your personal data (the repo ignores photos and backups).

1. **Create a free GitHub account** at <https://github.com/signup> (skip if you have one).
2. **Create a repository:** click the **+** (top right) → **New repository**.
   - Name: `wardrobe`
   - Choose **Public**
   - Leave everything else unticked → **Create repository**.
3. **Upload the project files.**
   1. **Unzip** the `wardrobe-app.zip` you downloaded (right-click → *Extract All*). Open the unzipped folder until you see `package.json`, `src`, `public`, `README.md`…
   2. On Windows, make hidden items visible: in File Explorer click **View → Show → Hidden items** (on Mac Finder press **Cmd + Shift + .**). You should now also see a folder called `.github`.
   3. On the new empty repo page click **uploading an existing file**.
   4. Select **everything inside** the folder (Ctrl+A / Cmd+A) and **drag it all** into the GitHub page. Wait until every file shows as uploaded (this can take a minute).
   5. Scroll down and click **Commit changes**.
   6. **Check the `.github` folder arrived:** on your repo's main page you should see `.github` in the file list. If it is missing, do this instead: click **Add file → Create new file**, type exactly `.github/workflows/deploy.yml` into the name box (typing the `/` creates folders), open the `deploy.yml` file from the unzipped `.github/workflows` folder in Notepad, copy all its text, paste it into GitHub, then click **Commit changes**.
   - (Alternative with no dragging: install **GitHub Desktop** from <https://desktop.github.com>, choose *File → Add local repository* → the unzipped folder → *Publish repository*, and untick “Keep this code private”.)
4. **Turn on Pages:** repo → **Settings** → **Pages** → under *Build and deployment* set **Source** to **GitHub Actions**.
5. **Wait ~2 minutes.** Open the **Actions** tab; when the “Deploy to GitHub Pages” run shows a green tick, your app is live at
   `https://YOUR-USERNAME.github.io/wardrobe/`
   (the exact link also appears under Settings → Pages).

From now on, every time you upload changed files to the `main` branch, the site updates itself.

## Part 2 — Install on your iPhone

1. On the iPhone open **Safari** (it must be Safari, not Chrome) and go to your link.
2. Tap the **Share** button (square with an arrow, bottom of the screen).
3. Scroll and tap **Add to Home Screen** → **Add**.
4. Open **WARDROBE** from the new home-screen icon. It opens full screen, like a normal app.
5. Wait a few seconds on first launch, then open **Settings** (side menu ☰ → Settings). **Ready to use offline** should show **Yes**.
6. **Test offline:** switch on Airplane Mode, open the app, add an item. It should work.

> Important: the installed app has its **own storage**, separate from Safari. Anything you add while just browsing in Safari will not appear in the installed app. Always add clothes from the home-screen icon.

**Language:** open the menu (☰) and tap the 🇬🇧 or 🇮🇹 flag above *Settings* to switch between English and Italian. **Archive** is also in the menu, below the categories.

Everything starts empty except optional **sample data**: Settings → *Remove sample data* (or *Add sample data* to explore).

## Part 3 — Back up your wardrobe (please do this!)

iPhones can delete a web app's storage if you don't open it for a long time or the phone runs very low on space. A backup protects you.

- **Settings → Back up** → in the share sheet choose **Save to Files** → pick **iCloud Drive**. Do this monthly and after adding many items. The app reminds you after 30 days.
- **Restore** (new phone, or data lost): install the app, **Settings → Restore**, choose the `.zip` file.
  - **Merge** keeps what's on the phone and adds anything missing (no duplicates).
  - **Replace everything** erases the phone's wardrobe first, then restores the backup.
- A backup contains clothes, all photos, outfits (with exact layout), trips, archive and locations.

## Part 4 — Updating the app (your data is safe)

1. Upload changed files to GitHub (or push with GitHub Desktop). Wait for the green tick in **Actions**.
2. Open the app with internet on. A banner says **“A new version is available — Update now”**. Tap it.
3. Updates only replace the app's code. Your data is in a separate database. Future changes to the data structure use **versioned migrations** (`src/db/schema.ts`) that keep existing data. It's still wise to back up before big updates.

## Troubleshooting

| Problem | Fix |
|---|---|
| Page shows 404 | Check Settings → Pages is set to **GitHub Actions**, and the Actions run is green. |
| Actions run failed | Open it, read the red step. Most often a file was missing from the upload (`package.json`, `package-lock.json`, `src`, `public`, `.github`). |
| No “Add to Home Screen” | You must use Safari, not an in-app browser or Chrome. |
| Items “disappeared” | You may be in Safari instead of the home-screen app (separate storage). Open the home-screen icon. |
| Offline says “Not yet” | Open the app once with Wi-Fi, wait ~10 seconds, reopen Settings. |
| Old version still showing | Fully close the app (swipe up), reopen with internet; tap **Update now** if shown. |
| Photo won't upload | Try a JPEG or PNG. iPhone HEIC photos picked from the library are converted automatically. |

## iPhone limitations to know

- Storage is **not guaranteed permanent** on iOS (see backups above). Installing to the Home Screen helps; backups are the real safety net.
- iOS has no “background sync” — nothing ever syncs between devices. Use backup/restore to move data.
- Transparent PNG cut-outs keep their transparency. Normal photos keep their background (no automatic background removal).
- Backups use the iOS share sheet; choose **Save to Files**.

## For developers

```bash
npm install       # once
npm run dev       # local preview at http://localhost:5173
npm test          # data/backup tests
npm run build     # production build into dist/
npm run preview   # serve the production build (service worker active)
npm run icons     # regenerate home-screen icons
```

Structure: `src/db` (Dexie schema, repository, backup, trips, sample data) · `src/pages` (screens) · `src/components` (shared UI) · `src/lib` (images, filters, outfit canvas, PWA). Routing uses `#/` URLs so GitHub Pages needs no server rules. The build uses relative paths, so it works under `/wardrobe/` or any other repo name.

**What is not built yet:** managing your own categories, locations and occasions from Settings (they are stored in the database and ready for it), multi-touch pinch on the outfit canvas, and a physical-iPhone test pass.

## Background removal (cut-out photos)

New photos (upload or camera) are offered a background removal step with a preview: compare with the original, retry (fast / high quality) or keep the original. The wand button on any photo in the edit screen does the same for existing images. Turn it off in Settings → Photos.

- Runs fully on your phone using the free IMG.LY open-source model. Nothing is uploaded.
- The first use downloads the model (about 44 MB standard, 88 MB high quality) from your own site; afterwards it works offline. Settings → Photos can pre-download it.
- The model files are copied into the site at build time, so the published site is about 190 MB (well under GitHub Pages' 1 GB limit).
- Licence note: `@imgly/background-removal` is AGPL-3.0. Fine for a personal app whose source is public on GitHub; keep the repository public.
