# DJoyride

Say what you feel and hear it. A music app for the web, at
<https://djoyride.com>. Beta: running, not finished.
It was called Klangy until 31 December 2026: the repository, the service and the
names in the code still are.

- **Listen.** Write "something melancholic for a rainy night, no singing", or
  touch the record: every light on it is a piece, in the colour of its feeling.
  A set is put together, and every offer says why it is there.
- **All music.** One table to sort and filter, a page for every piece and
  person, playlists to drag, rename, undo and bring into the best order.
- **Mix.** Two records to touch. Put one on and it says what goes with it and
  why; the second is made to fit. Take the drums out of one and the music out of the
  other. Pads, a sentence under each record, a keyboard,
  a controller, or it mixes by itself.
- **Make.** "Moonlight as deep house" is a finished track, seen as a record: press
  a ring and a drum or a note is there, say what should change, put a second
  recording on top.

What it learns of a listener stays in their browser. The recordings are public
domain, CC0, CC BY or CC BY-SA, each with its source: `player/audio/CREDITS.txt`.

## How it is built

| Where                                                                              | What                                                                    |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [`@bitbaum/soundkit`](https://github.com/bitbaum/kits/tree/main/packages/soundkit) | The engine: sets, likeness, taste, mixing, the studio. Improve it there |
| `player/`                                                                          | The app a person sees: static files, every language, no framework       |
| `app/`, `lib/`                                                                     | The server around it: accounts, what is new, health, security headers   |
| `scripts/stage.mjs`                                                                | Puts `player/` and the two packages it uses into `public/`              |
| `scripts/look.mjs`                                                                 | Opens the player in a real browser and says what is cut off or faint    |

## Run it

```bash
pnpm install
pnpm dev                     # http://localhost:3000
```

The player needs no database. Accounts do: `cp .env.example .env.local`, fill in
`DATABASE_URL`, then `pnpm run db:migrate`. `pnpm run verify` is the definition
of done, and CI runs it verbatim.

The recordings are not in this repository. They are served through this site
from the origin in `RECORDINGS_ORIGIN` (tlonix.com when it is not set).

### A new recording

1. Read its licence on its own page: public domain, CC0, CC BY or CC BY-SA.
2. `player/tools/music/import.mjs` prepares the file. It goes to
   `site/audio/` in [bitbaum/tlonix](https://github.com/bitbaum/tlonix).
3. Write its entry in `player/data/music.json`.
4. `player/tools/music/analyse.mjs` measures it, `player/tools/ear` lets the music
   model hear it, `player/tools/music/credits.mjs` writes the credits.
5. In bitbaum/tlonix, `node scripts/music-from-klangy.mjs <this checkout>/player/`
   takes the catalogue over for that site and writes the credits beside the files.
   Its test (`scripts/music.test.ts`) fails unless files, catalogue and credits
   change in one pull request. That one is merged first; the entry here follows
   once the files are served.

### Words

The English page is `player/index.html`; words in scripts go through `t("…")`.
After changing either: `python3 -I player/tools/i18n/build.py`, translate the new
keys in `player/i18n/<language>.json`, then the same command with `--build`.

MIT licensed. The recordings keep their own licences.
