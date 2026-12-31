---
title: What a program can and cannot hear
summary: Clapping along to dance music is nearly solved. Key, chapters and drops are not, and many of the best programs are not free for everybody to use.
date: 2026-12-31
---

Put on a techno record and clap along. You have the beat within seconds, and so has a program. Now put on a slow piano piece. You still find it. The best program claps firmly, often in the wrong place.

How DJoyride measures stands in “How a program hears a recording”. This is about how good measuring can be.

## Clapping along

The best beat program that is free in all its parts dates from 2024. The test: beats marked by hand, 70 thousandths of a second of leeway, 100 is perfect. On 993 pieces of ten kinds of music that it never met in training it scores 89.1 for beats and 78.3 for the first beat of the bar.[^1]

```chart
kind: bar
title: Score out of 100 of the best free beat program, by kind of music
series Beats: Dance=98.2, Pop=95.8, Mixed=89.1, Classical=77.1
series First beat of the bar: Dance=96.6, Pop=90.7, Mixed=78.3, Classical=66.3
```

Only the mixed pieces were kept out of training, so the other bars flatter it a little. On 217 excerpts chosen for being hard it falls to 62.7. A study of 2026, not yet reviewed, found that it is not unsure there: it marks beats firmly, often on a real piano stroke, and wrongly.[^2]

Two programs without training scored 57 and 69 on the same 993 pieces.[^3] They had to follow the music as it played, which is harder.

## Twice as fast, or half

A wrong tempo is mostly wrong by a factor: twice, half, three times. On the 993 mixed pieces, three programs were right up to such a factor about 95 times in 100, and named the tempo itself only 70 to 83 times. On 664 samples of dance music a network of 2021 reaches 97.6 and 90.2.[^4]

## Key, chords and chapters

On 604 samples of dance music, the best networks name the right key for 67.9 in 100. A far simpler method compares the twelve notes of a track with a fixed pattern for each key. With patterns tuned by hand for dance music it reaches 63.7. With patterns made for classical music it reaches 33.6 on the same tracks.[^5]

Chords have stood still since 2013.[^6] On 471 pop and rock songs, four networks all put the right plain chord on about 83 percent of the playing time.[^7]

For chapters, the classic method listens for where the sound changes, and finds 27.3 in 100 chapter starts in pop songs to within half a second. A method that prefers chapters of eight bars finds 64.4, with no training. One group measured both.[^8]

For build-up and drop, two papers exist.[^9] We could not open their results, and found no ready program.

## Taking apart and stretching

Splitting a recording into drums, bass, voice and the rest is scored in decibels, on 50 test songs. Three decibels more is plain to hear. One program reaches about 9, where one of 2019 reached about 6.[^10]

Stretching changes the speed of a recording and keeps its pitch. In the one large listening study, with 263 people and 42,529 ratings, every method sounded better the smaller the change, and slowing down sounded worse than speeding up.[^11] For the 8 percent either way that a DJ uses, we found no published listening test.

## Free to study, not free to use

What a trained program has learned sits in a file of numbers, its weights. Many of the best weights carry a non-commercial licence: anybody may study them, nobody may build them into something that earns money. DJoyride has to be able to earn its keep one day, so such weights are closed to it.

That rules out the long-standing standard tool for beats[^12] and the large models that name the kind and mood of music.[^13] The author of the splitting program above calls the licence of its weights unclear.[^10] The beat program of 2024 is the exception: its small version, 8 megabytes, loses about one point.[^1]

For “sounds like”, one small model with free weights found the right song among its first ten for 47.5 in 100 descriptions, against 31.7 for another free one.[^14] Only its makers have measured that.

## What DJoyride does with it

Today DJoyride works out beats, notes and chapters by arithmetic, with no trained model. The tests support three of its habits. Drums run as fast as the piece, half as fast or twice: the very factor the tempo tests show. DJoyride compares the twelve notes of two records and trusts no key name, rightly, when the best program gets one key in three wrong. Its bass plays a note that sounds in the music in 96 of 100 beats, and no chord network is shown to beat that.

Three things go against us. For beats played by hand DJoyride uses a method from 2007. The tests suggest a trained program is clearly better, above all at the first beat of the bar. Our chapters are fixed windows of eight bars, and the method that scored 64.4 lets the cuts move. And two claims have no published test behind them. “No recording is bent by more than a fifth of its speed” rests on our own ears. How often our mark for a drop is right, nobody has counted.

What follows:

- Next: run the small beat program beside our arithmetic, and trust a beat less where the two disagree.
- Next: choose between half and double tempo from the drum pattern DJoyride already measures.
- Next: let chapter cuts move, with eight bars preferred.
- Next: to match two tempos, speed the slower record up first.
- Not built yet: a record taken apart into clean drums, bass and voice, which waits for weights that are clearly free.

## What is not known

Whether a trained program beats one tempo and one starting point on dance music. No paper compares them. We can mark the first bar by hand in our 74 steady-beat records, and count.

At what stretch a listener notices. We can play 20 seconds of ten records from 2 to 20 percent faster and slower, and ask which is untouched.

For ambient music we found no beat study, and for drops no number.

[^1]: [Foscarin, Schlüter, Widmer](https://arxiv.org/abs/2407.21658), ISMIR, 2024.

[^2]: [The SMC Blind Spot](https://arxiv.org/abs/2605.12287), arXiv preprint, 2026.

[^3]: [Heydari, Cwitkowitz, Duan](https://arxiv.org/abs/2108.03576), ISMIR, 2021.

[^4]: [Musical Tempo Estimation Using a Multi-scale Network](https://ar5iv.labs.arxiv.org/html/2109.01607), arXiv preprint, 2021.

[^5]: [Korzeniowski and Widmer](https://arxiv.org/abs/1706.02921), EUSIPCO, 2017.

[^6]: [Korzeniowski and Widmer](https://arxiv.org/abs/1612.05082), arXiv, 2016.

[^7]: [Park, Choi, Jeon, Kim, Park](https://arxiv.org/abs/1907.02698), ISMIR, 2019.

[^8]: [Marmoret, Cohen, Bimbot](https://arxiv.org/abs/2311.18604), arXiv preprint, 2023.

[^9]: [Yadati, Larson, Liem, Hanjalic](https://zenodo.org/records/1417081), ISMIR, 2014.

[^10]: [Rouard, Massa, Défossez](https://github.com/adefossez/demucs), ICASSP and the program's own page, 2023.

[^11]: [Roberts and Paliwal](https://ar5iv.arxiv.org/html/2006.00848), Journal of the Acoustical Society of America, 2020.

[^12]: [madmom](https://github.com/CPJKU/madmom), the program's own page, read 2026.

[^13]: [Li et al.](https://huggingface.co/m-a-p/MERT-v1-95M), ICLR, 2024.

[^14]: [vibe-embed](https://huggingface.co/Divi19/vibe-embed), the model's own page, read 2026.
