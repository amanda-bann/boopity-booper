# Deploying Boopity Booper

The game is a static site on GitHub Pages: `https://<your-github-username>.github.io/boopity-booper/`.
Every push to `main` runs `.github/workflows/deploy.yml`, which does these steps in order:

1. `npm ci` installs the exact versions in `package-lock.json`.
2. `npm test` runs the Vitest suite.
3. `npm run build` builds the site into `dist/`.
4. `npm run size` checks the first-load size budget (under 3 MB).
5. The workflow uploads `dist/` and publishes it.

If any step fails, nothing is published and the live site stays on the last good version.

## One-time setup (Amanda)

1. **Create the repo.** On github.com, go to **New repository**. Name it exactly `boopity-booper`. The name matters because Vite's `base` in `vite.config.js` is `/boopity-booper/`. Make it **Public** (Pages on a free account needs a public repo). Don't add a README, .gitignore or licence. The project already has a .gitignore, and GitHub's own files would clash with the first push. Then, under **Settings → Code security**, turn on **Secret scanning** and **Push protection**.
2. **Turn on Pages.** In the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. There's nothing else to set.
3. **Push for the first time** from the project folder. Do step 2 first, or the first deploy fails (if it does, open **Actions** and choose **Re-run all jobs**). Everything is already committed, so there's nothing to add:
   ```sh
   git status            # should say "nothing to commit, working tree clean"
   git remote add origin https://github.com/<your-github-username>/boopity-booper.git
   git push -u origin main
   ```
4. **Watch it run.** Open the repo's **Actions** tab and select **Deploy to GitHub Pages**. The `build` job and then the `deploy` job should go green, which takes about 1 to 2 minutes. The first run can wait a few seconds while GitHub creates the `github-pages` environment.

## Checking the public link

- The link appears on the finished run (under the `deploy` job), and also under **Settings → Pages** ("Your site is live at …").
- Open it in a **private window** on your phone, so you get an empty cache like a new playtester.
- To confirm you're seeing the newest version, open the browser dev tools. Under **Network**, the `index-<hash>.js` file name should change when the game code changes.
- Pages can take up to a minute after the run finishes to serve the new files. If the page looks old, wait a moment and reload.
- Run `npm run build && npm run preview`, then open `http://localhost:4173/boopity-booper/`. This serves the same build locally, under the same `/boopity-booper/` path.

## Rolling back

Use either of these:

- **Fastest: re-deploy an older commit without changing git history.** Open **Actions → Deploy to GitHub Pages** and find the run for the last good commit. Open it and choose **Re-run all jobs**. Pages then serves that build again. GitHub only lets you re-run runs from the last 30 days. For anything older, use the revert below. The next push to `main` deploys the latest code again, so fix the problem before you push.
  *Note:* a re-run uses that run's original commit. **Run workflow** (workflow_dispatch) always builds the current tip of `main`, so it can't roll back.
- **Permanent: revert the bad commit.** Run `git revert <bad-sha>` and then `git push`. This deploys a new build without the bad change.

## The size budget (`npm run size`)

`scripts/check-size.mjs` reads `dist/` after a build and prints a table. The script has more detail in its header comment. The first load counts:

- `index.html`, the entry JS and everything it imports statically (from `dist/.vite/manifest.json`). This includes the separate `phaser-<hash>.js` chunk.
- Every photo listed in `src/data/dogs.json`.
- Every `'assets/...'` path written in `src/scenes/Boot.js` and `src/scenes/Preload.js` (right now the logo, `boop.wav` and `sneeze.wav`), plus `MUSIC_SRC` from `src/config.js` (`mountain-king.m4a`).

JS, CSS and HTML are measured **gzipped**, because Pages serves them gzipped. Images and audio are measured **raw**. Lazy `import()` chunks and everything under `dist/vendor/` (the on-demand MediaPipe files) are listed separately and don't count. The check fails at 3,000,000 bytes or more. It also fails if a file that Preload loads is missing from `dist/`.

## Build notes

- The site runs from `/boopity-booper/`, not `/`. Any code that builds a URL must start from `import.meta.env.BASE_URL`, as Preload already does. Use paths like `assets/...` with no leading slash, and put the files in `public/`.
- Phaser is in its own hashed chunk, so returning players keep it cached when only game code changes.
- Chunks behind `import()` are never preloaded on first load. They download only when the code actually calls `import()`.
- There are no production source maps. For local debugging, use `npx vite build --sourcemap`.
- The workflow deletes `dist/.vite/` (the build manifest) before uploading. The size check needs it, but players don't.

## Action pinning

The workflow pins actions to **major versions** (`actions/checkout@v5`, `actions/deploy-pages@v4` and so on). All of them are GitHub's own first-party actions, and the workflow has no secrets and only Pages permissions. For a hobby game, the low upkeep is worth the small risk. If the repo ever gets secrets or third-party actions, pin those to full commit SHAs (`uses: owner/action@<40-char-sha> # vX.Y.Z`) and turn on Dependabot for `github-actions` to keep them updated.
