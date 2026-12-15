# Upskilling — web

Short session pages, served at `/upskilling/`. Unlisted: don't link to it from the other
sites; every page is `noindex`. There's no password, and this repo is public, so anyone
can read it: no trainer's guides and no answer keys here.

- `content/*.json`: the text, a game a file. `content/code/`: the code it shows.
- `site/`: the style and pictures, copied as they are.
- `build.mjs`: builds `dist/` with plain Node: `node upskilling/build.mjs`. The list of
  games is at its top.

Pushing to `main` deploys it with the other sites.
