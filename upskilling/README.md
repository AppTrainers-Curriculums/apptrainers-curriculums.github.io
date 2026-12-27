# Upskilling — web

Short session pages, served at `/upskilling/`. Unlisted: don't link to it from the other
sites; every page is `noindex`. There's no password, and this repo is public, so anyone
can read it: no trainer's guides and no answer keys here.

- `content/*.json`: the text, a game a file. `content/code/`: the code it shows. A game with
  `byDay` in `build.mjs` has a page a day: `parts` are taught together, `afternoon` is the
  list of what to do alone, and `alone` has those parts, in full, for students too. A
  script with `"given": true` is ready-made: the page tells students to copy it.
- `site/`: the style and pictures, copied as they are.
- `files/`: what students download, made by `make-files.py` from the course project's
  `Student Files/`. Served beside each code page.
- `build.mjs`: builds `dist/` with plain Node: `node upskilling/build.mjs`. The list of
  games is at its top.

It also builds the students' code pages (`dist-code/`), from the same code files: Tank
Arena's is at `/tank-arena-code/`. A day with no code (`settings` in `build.mjs`) has a page
of its settings instead: Day 1's is at `/build-a-world/`. They never link to `/upskilling/`.

Pushing to `main` deploys it with the other sites.
