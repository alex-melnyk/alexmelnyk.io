# alexmelnyk.io

Personal homepage, served by GitHub Pages at https://alexmelnyk.io.

- The profile photo loads from GitHub (`https://github.com/alex-melnyk.png`), so a new
  GitHub avatar shows here too; `assets/avatar.jpg` is the fallback if GitHub is unreachable.
- The tab icon is `assets/icon-64.png` (`icon-180.png` for iPhone), made from the photo. Browsers keep icons
  for long, so give the files a new name when the photo changes.
- `assets/og.png` is the 1200×630 link preview.
- Fonts are self-hosted: JetBrains Mono and Space Grotesk, both under the SIL Open Font
  License (`assets/fonts/OFL-*.txt`).
- Stats load live in the browser from pub.dev (the packages listed in the table, plus `EXTRA` in
  `assets/app.js`) and the GitHub API, cached for 6 hours; the numbers in the HTML are the fallback.
