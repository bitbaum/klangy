# Languages

The languages DJoyride speaks are one list: `i18n/languages.json`, English first. The pages,
the player, the checks and the live check read it. Each language's own name and its
direction come from the fleet's `@bitbaum/langkit`, so a language is called the same
everywhere, and without a country as long as DJoyride has one form of it ("Português", not
"Português (Brasil)").

## Adding a language

    node scripts/languages.mjs add ru

That puts it on the list, makes its empty tables, writes every file that names the
languages, and prints what is left to translate. Ask again at any time:

    node scripts/languages.mjs missing ru

What a language needs, all from English:

| What                                        | Where                                             | How much                  |
| ------------------------------------------- | ------------------------------------------------- | ------------------------- |
| The words of the pages                      | `messages/<code>.json`                            | small                     |
| The words of the player                     | `player/i18n/<code>.json`, same keys as `en.json` | about 1,300 messages      |
| The pages About, Beside the others, Science | `content/pages/<code>/*.json`                     | three files               |
| The white paper                             | `content/science/<code>/*.md`                     | sixteen articles          |
| Pictures of the app in that language        | `player/img/about/<code>/`                        | three, by `pnpm run look` |

Then:

    python3 -I player/tools/i18n/build.py --build    # the player's pages in that language
    pnpm run check:languages && pnpm run check:messages && pnpm run check:player
    pnpm exec vitest run lib/pages.test.ts lib/player.test.ts lib/words.test.ts

A language is live when nothing is missing. Until then the checks fail, so no page in
another language can show stray English.

## What a sentence means

Reading a typed or spoken sentence ("something calm without piano", "stop in 20 minutes")
is `@bitbaum/soundkit`'s, and it has its own word lists: English, German, French, Spanish
and Portuguese (`LANGS`). In a language it has no words for (Russian, Japanese and Chinese
today):

- what the page itself offers to press or shows as an example is read as the English it
  was written in (`writtenBy`, used in one place: `heardHere` in `player/js/music.js`);
- anything else somebody says is read by the model behind `/api/wish`, `/api/deck` and
  `/api/idea`, which take any language;
- a key is called by its own name (`keyCalled`).

`lib/words.test.ts` checks, for every language on the list, that each sentence the page
offers is understood. Word lists for a new language are soundkit's work, about sixteen
files of it, and make the page understand free sentences without a network.

## Type and marks

- Latin and Cyrillic are set in the fonts in `player/fonts/`. The Cyrillic letters are
  files of their own with a `unicode-range`, so only a page that has some fetches them. A
  script that these fonts do not have (Greek, Arabic) needs the same: cut it from the same
  typefaces, add an `@font-face` in `player/css/style.css` and `app/globals.css`.
- Japanese and Chinese use the device's own typefaces. Nothing is slanted there, and lines
  break where the language allows (`:lang(ja), :lang(zh)` in the same two files).
- Words in a row and the end of a sentence are messages like any other: `COMMA` and
  `STOP` in `player/js/base.js` ("、" and "。" in Japanese). Never join words with `", "`.
- A count needs a plural message (`{n, plural, ...}`): Russian has four forms.

## A language that changes its code

Portuguese was `pt-BR` until 31 December 2026 and is `pt` now, as in soundkit. An old
address still leads to the new one: `MOVED` in `lib/player.ts`, used by `proxy.ts`.

## One language leaking into another

`langkit check` (in `verify`) compares the message tables. From langkit 0.5.0 there is
also a check of the rendered page (`@bitbaum/langkit/rendered`), which sees words that
come from data and from fallbacks. It belongs in `pnpm run look`; not wired in yet.
