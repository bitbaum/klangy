---
title: How a program hears a recording
summary: Beats, notes and colour, measured once for every recording. And why it matters to know when you do not know.
date: 2026-12-28
---

Before DJoyride can say that two pieces go together, it has to know them. Every recording is listened to once, by a program that writes down what it heard as numbers.

## What it measures

- **How much happens:** how often and how strongly the sound changes.
- **Colour:** bright or dark, thick or thin, as twelve numbers.
- **Notes:** how strongly each of the twelve notes sounds, for every beat. That tells more than the name of a key: many pieces leave their key, and some never had one.
- **Beats:** where they fall, how many make a bar, and how even they are.
- **Loudness:** as the ear weighs it, along the whole piece.

## Two kinds of time

A machine keeps time exactly. There one tempo and one starting point describe a whole track, and DJoyride looks for those two numbers.

Somebody at a piano does not. The beat waits before a high note and hurries through a run. DJoyride follows such a beat from stroke to stroke, with a method that Daniel Ellis described in 2007.[^1] Of all the ways to lay beats through a piece, it takes the one that falls on the strongest strokes and stays the most even.

## Knowing that you do not know

A program always finds a beat, even in the sound of the sea. So one more number matters: how sure it is. DJoyride checks how often a stroke really falls where it expects one, for every stretch of sixteen beats. Only where that is high does it draw a piece along with drums. Where it is not, it says so and leaves the beat alone.

```stats
205 | recordings measured
74 | with a steady beat
16.5 | hours of music
```

## What is not known

What a piece means. A program can tell that a chord is dark. It cannot tell that it was written after a funeral. For that there is a person who has read about it, and what they wrote stands beside the numbers.

[^1]: Daniel P. W. Ellis: _Beat Tracking by Dynamic Programming_. Journal of New Music Research 36, 2007.
