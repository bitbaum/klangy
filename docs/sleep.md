# Music to fall asleep to

What DJoyride plays when somebody says "I can't sleep", and why. The arithmetic is
`suddenOf` and `restOf` in [@bitbaum/soundkit](https://github.com/bitbaum/kits)
(`packages/soundkit/src/rest.ts`); how it ends is `player/js/sleep.js`.

## What is known

- Music helps people **feel** that they slept better, most clearly after weeks of
  nightly use. For sleep measured with instruments that has not been shown
  ([Cochrane review, 2022](https://www.cochrane.org/CD010459/SLEEP_music-for-insomnia-adults)).
  So DJoyride promises nobody a number of minutes.
- **Tempo says next to nothing.** Of the features that make listeners call a piece
  sleep-inducing, brightness and the number of events weigh most, a clear pulse less,
  and beats a minute not at all
  ([Kirk et al., 2025](https://doi.org/10.1371/journal.pone.0330268)).
- **What wakes is the step, not the level.** Sleepers were roused by sounds that stood
  about 17 dB above what was there before, whatever their loudness (Stanchina et al.,
  2005, in _Sleep Medicine_). A sound that rises quickly wakes like a louder one.

Two limits. What wakes people was studied with aircraft, alarms and voices, hardly ever
with music. And how a piece feels to somebody matters more than anything measured: that
is why whoever asks for Satie gets Satie.

## What is measured

For every recording, `sudden`: how far its sounds stand out from the last ten seconds, in
decibels as the ear weighs them, with a decibel more for every four a second they rise.
Two numbers, one for about once a minute and one for the worst moment. What lies more than
10 dB under the mean does not count: a bedroom is not silent.

`restOf` makes 0 to 1 of it. Less for a beat, for loudness that grows and grows, for a
voice, for much that happens, for glare. From 0.5 on a piece may be in a set for sleeping.

## What it found

Of 205 recordings, 24 are restful, and two thirds of them are ambient (17). Slow piano is not
among them: its notes die away, and every new one comes out of the quiet. Before this was
measured the first piece for "music to fall asleep" was a sarod solo, one of the five most
sudden recordings here, because a label said "Serene".

## What it does

- The set begins with the liveliest restful piece and ends with the stillest. It is rather
  short than filled up with something that wakes.
- It gets slowly quieter, stops after 45 minutes and stays silent. The time is written
  beside it, and a press lets it play on. (An iPhone lets no page change how loud it is;
  there it only stops.)

## What is not known

Whether it works. The weights are a beginning, taken from studies of other sounds, and
nobody has slept with it yet. What would tell: which sets people let run to the end, night
after night, and which they stop.
