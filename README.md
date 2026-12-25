# Birthday Experience

An immersive 3D birthday experience built with React, TypeScript, Vite, and React Three Fiber.

## Live site

https://roxlodoescode.github.io/Happy-Birthday-/

The site is built and deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Production build

```bash
npm run build
npm run preview
```

The production output is generated in `dist/`.

## Tech stack

- React 19 + TypeScript
- Vite
- Three.js + React Three Fiber / Drei
- Tailwind CSS 4
- GSAP
- Howler.js and Web Audio synthesis

## Notes

- Audio playback in browsers may require an initial user interaction due to autoplay restrictions.
- Generated build output and installed dependencies are intentionally excluded from version control.
