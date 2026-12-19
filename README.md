# Portland Activity Guide

Static site hosted on GitHub Pages with client-side AES-256 encryption via [StatiCrypt](https://github.com/robinmoisson/staticrypt).

## Commands
- `make` (or `make local`) — **Default.** Starts a local HTTP server and opens both encrypted (`index.html`) and source (`src/index.html`) pages in your browser.
- `make setup` — Checks for `npm`, creates `.env`, installs dependencies, and decrypts `index.html` into `src/index.html`.
- `make build` — Encrypts `src/index.html` into the root `index.html` for deployment.
- `make decrypt` — Decrypts root `index.html` back into `src/index.html`.

## First-Time Setup
1. Install [Node.js](https://nodejs.org/) and `make`.
2. Run:
   ```bash
   make setup
   ```

## Editing & Deploying
1. Run `make` and edit `src/index.html`. Changes will reflect in the browser when refreshed.
2. Encrypt your changes:
   ```bash
   make build
   ```
3. Commit and push:
   ```bash
   git add index.html
   git commit -m "<commit message>"
   git push
   ```

## When to Run `make decrypt`
Because `make setup` already decrypts on initial setup, you only need `make decrypt` manually when:
- **Syncing remote updates:** After `git pull` brings down a newer `index.html` from GitHub.
- **Reverting local edits:** To discard unbuilt changes in `src/index.html` and restore it from the committed `index.html`.
- **Verifying a build:** To confirm after `make build` that your `.env` password cleanly decrypts `index.html`.

