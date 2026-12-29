# bHaptics VRChat packages

The VPM repository is published at [vpm.bhaptics.com/index.json](https://vpm.bhaptics.com/index.json).
Edit `source.json` to change the repository metadata or package sources.

## Local development

Use Node.js 22.18+ and npm.

```sh
npm ci
npm run dev
```

The Vite dev server proxies `/index.json` to the published repository.
The page uses TypeScript and plain CSS. Edit `index.html`, `src/main.ts` and `src/style.css`.

## Production preview

Save a generated listing in `public/index.json` before building. To preview with the live data, run

```sh
curl -fsSL https://vpm.bhaptics.com/index.json -o public/index.json
npm run build
npm run preview
```

## Publishing

On relevant pushes to main or a manual **Build Repo Listing** run, GitHub Actions
runs [package-list-action](https://github.com/vrchat-community/package-list-action)
with empty HTML and JS templates, copies the generated listing to `public/index.json`,
then builds and deploys `dist/` to GitHub Pages. The listing is ignored by Git.
Run the workflow manually to pick up upstream releases between pushes.
