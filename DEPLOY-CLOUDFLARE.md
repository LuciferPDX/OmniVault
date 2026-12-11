# Deploying OmniVault Website + Interactive PWA Demo to Cloudflare Pages

## Directory Layout
- `/` (`index.html`, `nate1.jpeg`, `ara1.png`) — Main OmniVault marketing website
- `/demo/` — Built Vite + React PWA interactive demo (`base: '/demo/'`)

## Build & Deploy Steps
1. Place your founder photos (`nate1.jpeg` and `ara1.png`) in the root folder next to `index.html`.
2. Build the PWA inside `/demo`:
   ```bash
   cd demo
   npm install
   npm run build
   ```
3. Copy the compiled static output from `demo/dist/*` into `demo/` (or point your Cloudflare Pages build script to output both root static files and `demo/dist` into a single `public/` folder):
   ```bash
   mkdir -p public/demo
   cp index.html nate1.jpeg ara1.png public/
   cp -r demo/dist/* public/demo/
   ```
4. Upload `public/` to **Cloudflare Pages** (or connect your Git repo with build output directory `public`).
