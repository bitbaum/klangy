# A package carried along for a while

`bitbaum-soundkit-0.27.0.tgz` is `@bitbaum/soundkit` 0.27.0, packed from
[bitbaum/kits](https://github.com/bitbaum/kits) at `538c70d` the way its release
does it (`pnpm pack`). Its publishing runs on GitLab's free minutes, and those
were used up on 28 December 2026 until the new year. The fixes in it could not wait.

Once `npm view @bitbaum/soundkit version` says 0.27.0 or later, take it from there
again and delete this folder:

    pnpm add @bitbaum/soundkit@^0.27.0
