---
title: Making music without having learned it
summary: What beginners need from a music tool has been studied a little. What listeners and courts ask of machine-made music is clearer.
date: 2026-12-31
---

Somebody who never had a lesson opens a program that makes music. What must happen in the first minute so that they stay? We found no study that measured it. Studies begin later, once beginners are playing.

## Sounding right is not enough

Eight people, three of them new to the piano, improvised on eight buttons in three ways, up to three minutes each.[^1] First the buttons were eight notes of one scale, so nothing could sound wrong. Then a trained model played, whatever they pressed. Last, the buttons steered the model.

```chart
kind: bar
title: Eight people, three ways to play, scored from 1 to 5
series Enjoyed playing: Fixed scale=3.13, Model alone=3.75, Steered model=4.38
series Felt in control: Fixed scale=4.63, Model alone=1.75, Steered model=3.13
```

On the fixed scale people stopped after 92.6 seconds on average. With the steered model, which could surprise them, they played for 144.1 seconds, and all eight preferred it. Several complained that the same presses gave different notes each time. Eight people are too few for statistics, and we found no other such comparison.

## Steer, choose, repeat, finish

Beginners working with a music model said it made too much and never did the same thing twice. Researchers then let them make one voice at a time, set how close the result stays to an example, and compare several versions. With 21 people, in one short session, this raised trust, the feeling of control and the feeling that the piece was theirs.[^2]

In four experiments, people who folded paper or built with Lego valued their own work about as highly as an expert's, but only if they finished it.[^3] For music nobody has measured this.

## Rhythm from one rule

Spread three hits as evenly as possible over eight steps and you get the tresillo, a rhythm from Cuba. A mathematical paper lists more than 40 traditional rhythms that this one rule gives.[^4] The well-known son clave is not among them, and nothing shows that listeners prefer evenness.

Syncopation means hits that fall beside the main beats. 66 people rated 50 funk drum patterns. They wanted to move most when a middling share of the hits was syncopated, neither few nor many.[^5]

## What listeners say

In a survey of 9,000 adults in 8 countries, 97 in 100 could not tell fully generated tracks from human ones, and 80 in 100 wanted such music labelled.[^6] The streaming service that paid for the survey sells such labelling.

In three experiments people liked music less when they thought a machine had composed it: clearly for classical pieces, not at all for electronic music.[^7]

## What the courts say

As of 31 December 2026:

- June 2024: the American record industry sued the song generators Suno and Udio for three large record companies.
- 25 November 2025: one of them, Warner, settled with Suno.[^8]
- 2 July 2026: the trade press reported that a New York judge had kept Sony's case against Udio at 333 works and refused 30,442 more.[^9]
- 31 July 2026: the Regional Court Munich I largely sided with GEMA, the German society for composers' rights, against Suno. Six works could be drawn out of its models again and again. The court called that copying and held the company responsible, not its users. This is the court's own account of its judgement, which is not final.[^10]

We found no American ruling on fair use, the rule there that allows some use without permission. That does not prove there is none. This is not legal advice.

## Which models an app can carry

DJoyride has to be able to earn its keep one day, and we want to say what it learned from. Each large generator fails one of the two. The trained MusicGen model, up to 3.3 billion learned numbers, may not be used in anything that earns money.[^11] ACE-Step sings under a licence that allows any use, but its page does not say what it was trained on.[^12] The commercial generators are closed.

In DDSP, by contrast, a small network steers ordinary sound-making, so a sung line becomes a violin while pitch and loudness stay under control. Its code may be used for anything.[^13] Such models ran in a browser in 2021.[^14] We did not check the licence of the ready-trained instruments.

## What DJoyride does with it

DJoyride makes its music by rules and holds no generator model, as two other articles here describe.

The research supports three things: every part can be opened and changed, a whole piece with an ending comes out, and DJoyride can say where everything comes from.

It also goes against us. We wrote that DJoyride seldom surprises, and in the eight-button study the way that could not surprise was played shortest. Our example, Für Elise as a tango, is the kind of music listeners mark down most once they believe a machine made it. And nothing measures whether our fourteen drum beats make you move.

What follows:

- Next: two or three versions of each part, chosen by ear.
- Next: “again, exactly” beside “another one”, so the same piece can come back.
- Next: one dial from straighter to more off-beat, set to the middle.
- Not built yet: hits spread evenly round a ring, with the rhythm's name.
- Not built yet: a label on every piece saying what it was made from and what you changed.
- Not built yet: a small learned model that gives the rules' notes the sound of a real instrument.

## What is not known

What happens in a beginner's first minute: we found no study of it, and no controlled study of the best-known beginner tools. We searched only briefly, so we may have missed some. Nobody has measured whether people call a piece from a rule-based tool their own. The label studies tested words like “made by a machine”, not a label that names the source and your own part.

DJoyride could measure the first itself: the time from opening the page to the first sound, and to the first kept piece.

[^1]: [Donahue, Simon and Dieleman](https://arxiv.org/abs/1810.05246), ACM Intelligent User Interfaces, 2019.

[^2]: [Louie, Coenen, Huang, Terry and Cai](https://doi.org/10.1145/3313831.3376739), CHI, 2020.

[^3]: [Norton, Mochon and Ariely](https://doi.org/10.1016/j.jcps.2011.08.002), Journal of Consumer Psychology, 2012.

[^4]: [Demaine et al.](https://arxiv.org/abs/0705.4085), arXiv, 2007.

[^5]: [Witek, Clarke, Wallentin, Kringelbach and Vuust](https://doi.org/10.1371/journal.pone.0094446), PLOS ONE, 2014.

[^6]: [Deezer and Ipsos](https://newsroom-deezer.com/2025/11/deezer-ipsos-survey-ai-music/), press release, 2025.

[^7]: [Shank, Stefanik, Stuhlsatz, Kacirek and Belfi](https://doi.org/10.1037/xap0000447), Journal of Experimental Psychology: Applied, 2023.

[^8]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/warner-music-group-settles-with-suno/), trade press, 2025.

[^9]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/sony-music-denied-bid-to-add-30k-recordings-to-its-udio-lawsuit/), trade press, 2026.

[^10]: [Regional Court Munich I](https://www.justiz.bayern.de/gerichte-und-behoerden/landgericht/muenchen-1/presse/2026/16.php), press release 16/2026, 2026.

[^11]: [Copet et al.](https://arxiv.org/abs/2306.05284), NeurIPS, 2023.

[^12]: [ACE-Step](https://github.com/ace-step/ACE-Step), project page, 2026.

[^13]: [Engel, Hantrakul, Gu and Roberts](https://arxiv.org/abs/2001.04643), arXiv, 2020.

[^14]: Carney, Li, Toh, Yu and Engel, HAI-GEN workshop at IUI, 2021.
