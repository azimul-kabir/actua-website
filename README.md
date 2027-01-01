# Actua Website

The official website for [Actua](https://github.com/azimul-kabir/actua), a native Android app for Actual Budget.

## Hosting

This is a static website with no build step. It is deployed with Cloudflare Pages, which publishes `main` on every push.

### Cloudflare Pages

- **Production branch:** `main`
- **Framework preset:** None
- **Build command:** empty
- **Build output directory:** `/`
- **Custom domain:** `actua.azimulkabir.com`

The homepage uses `motion.css` and `scripts/motion-showcase.js`. Bump the matching `?v=N` in `index.html` when changing either file so returning visitors get the updated assets. The support and legal pages use `style.css`.

`404.html` is served for unknown paths, and `robots.txt` points search engines at `sitemap.xml`.

### Legal pages

`privacy.html` and `terms.html` are generated from `PRIVACY.md` and `TERMS.md` in the [Actua repository](https://github.com/azimul-kabir/actua) by `scripts/update-legal.mjs`. Don't edit them by hand. The **Update legal pages** workflow runs it every four hours and commits any change, and the Actua repository can send a `privacy-updated` or `app-released` `repository_dispatch` event to update straight away. Run it locally with `node scripts/update-legal.mjs`.

### What's new

The **What's new** section and the release label in the hero are generated from the latest stable [Actua release](https://github.com/azimul-kabir/actua/releases). `scripts/update-whats-new.mjs` takes that release's Play Store notes (`fastlane/metadata/android/en-US/changelogs/<versionCode>.txt`), or the first bullets of its `CHANGELOG.md` section when there are none, and writes them between the `<!-- whats-new -->` and `<!-- release-pill -->` markers in `index.html`.

The **Update release notes** workflow runs it every hour and commits any change, which Cloudflare Pages then deploys. Run it by hand from the Actions tab, or locally with `node scripts/update-whats-new.mjs` and `node scripts/update-changelog.mjs`. To update straight after a release instead of within the hour, the Actua release workflow can send a `repository_dispatch` event of type `app-released` to this repository.

### Changelog and help

`/changelog` is a searchable archive of every dated version in the app repository’s `CHANGELOG.md`, including prereleases. The **Update release notes** workflow refreshes the generated entries in `changelog.html`. To generate from a local copy, run `ACTUA_CHANGELOG_SOURCE=/path/to/CHANGELOG.md node scripts/update-changelog.mjs`.

`/faq` contains setup, sync, backup, and support answers. The homepage’s `/#faq` link still takes visitors to the help section.

### App tour

The tour panels are visible in reading order without JavaScript. The script turns them into keyboard-accessible tabs, honors the device’s motion preference, and stores the visitor’s choice when they use the motion button.

### Promo video

The video demo plays `images/actua-promo.mp4` (1080p landscape H.264, 30 seconds without sound, about 5 MB) with the poster `images/actua-promo-poster.jpg`. It is self-hosted, so the page loads no third-party player or tracking, and `preload="none"` means the video only downloads when a visitor presses play. To replace it, overwrite both files, keep their names and change the `?v=` after them in `index.html`; Cloudflare Pages allows files up to 25 MiB.

### Supporter extras

The "Supporter extras" section (`#supporters`) describes the cosmetic perks of the Google Play version. Its screenshots live in `images/screenshots/{light,dark}/` as `accent-colors.jpg`, `custom-accent.jpg`, `themes.jpg`, `app-icon.jpg` and `widget-styles.jpg`; keep the copy in line with Manage → Appearance → Supporter extras in the app. It also covers the greeting, which has no screenshot.

The production website is:

https://actua.azimulkabir.com/

## Links

- Website: https://actua.azimulkabir.com/
- Developer website: https://www.azimulkabir.com
- Actua source and releases: https://github.com/azimul-kabir/actua
- Obtainium: https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/azimul-kabir/actua
- Discord: https://discord.gg/FhedEyP97f
- Google Play: https://play.google.com/store/apps/details?id=com.azimulkabir.actua
- Report an issue: https://github.com/azimul-kabir/actua/issues/new/choose

### Supporter Extras pages

`/refund` and `/contact` are served from their `.html` files by Cloudflare
Pages' clean URL handling. They reuse `style.css` and add `support.css` for
page-specific styles. The old `/support` page was removed; `_redirects` sends it
to the homepage's Supporter extras section (`/#supporters`).

**Website sales are not planned for now** (decided 2026-11-21). Supporter Extras
are sold only through the Google Play version, and the homepage and Refund page
say so. The earlier Paddle sandbox backend was removed (#43); it remains in git
history. Restarting website sales would need a new seller-of-record provider and
new legal copy in the app repository's `TERMS.md` and `PRIVACY.md`.

The legal generator preserves the Support Actua (`/#supporters`), Refund and
Contact footer links.

