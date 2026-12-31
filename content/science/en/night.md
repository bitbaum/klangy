---
title: An hour on the floor
summary: How a whole set is planned from one sentence.
date: 2026-12-28
try: An hour-long DJ set for a techno club
---

“An hour-long DJ set for a techno club.” A playlist would answer with an hour of techno. A set is something else. It is one thing, with a beginning, a height and an end.

## The shape of a night

DJoyride knows four shapes: people arrive, the floor is full, the last ones go home, and a whole night from start to end. Each is a curve of how awake the room should be. This is the one for a whole night:

```chart
kind: line
title: How awake the room should be, from the start of a set to its end
series A whole night: 0%=20, 10%=22, 20%=28, 30%=51, 40%=63, 50%=62, 60%=79, 70%=100, 80%=86, 90%=59, 100%=25
```

It climbs, takes a breath, is at its height after two thirds, and lands softly.

## Why not simply one after the other

If you always take the best next record, the good ones are gone early, and the hard changes pile up at the end. So DJoyride lets many orders grow side by side. After each step it keeps the sixteen best and drops the rest. In computer science this is called a beam search. What counts:

- how close each record is to the curve,
- whether the beats of two neighbours walk in step,
- how far the tempo jumps, because a room feels every jump,
- whether a record is really what was asked for.

For the techno club that gave 18 records, with 16 of the 17 changes in step. It takes a fraction of a second.

## When there is not enough

Nine of our recordings are techno. That is no hour. So others help out that come near, and DJoyride says how many of them are really what you asked for.

## What is not known

Whether the curve is right. It follows how DJs describe their nights, and not a measurement of rooms full of people. We would like to measure it.
