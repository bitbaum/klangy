---
title: Wie ein Programm eine Aufnahme hört
summary: Schläge, Töne und Farbe, einmal für jede Aufnahme gemessen. Und warum es wichtig ist zu wissen, wann man es nicht weiss.
date: 2026-12-28
---

Bevor DJoyride sagen kann, dass zwei Stücke zusammenpassen, muss es sie kennen. Jede Aufnahme wird einmal angehört, von einem Programm, das aufschreibt, was es gehört hat: in Zahlen.

## Was es misst

- **Wie viel geschieht:** wie oft und wie stark sich der Klang ändert.
- **Farbe:** hell oder dunkel, dicht oder dünn, in zwölf Zahlen.
- **Töne:** wie stark jeder der zwölf Töne klingt, für jeden Schlag. Das sagt mehr als der Name einer Tonart: Viele Stücke verlassen ihre Tonart, und manche hatten nie eine.
- **Schläge:** wohin sie fallen, wie viele einen Takt machen und wie gleichmässig sie sind.
- **Lautstärke:** so, wie das Ohr sie wiegt, das ganze Stück entlang.

## Zwei Arten von Zeit

Eine Maschine hält die Zeit genau. Da beschreiben ein Tempo und ein Anfangspunkt ein ganzes Stück, und DJoyride sucht diese beiden Zahlen.

Ein Mensch am Klavier tut das nicht. Der Schlag wartet vor einem hohen Ton und eilt durch einen Lauf. DJoyride folgt so einem Schlag von Anschlag zu Anschlag, mit einem Verfahren, das Daniel Ellis 2007 beschrieben hat.[^1] Von allen Möglichkeiten, Schläge durch ein Stück zu legen, nimmt es die, die auf die stärksten Anschläge fällt und am gleichmässigsten bleibt.

## Wissen, dass man es nicht weiss

Ein Programm findet immer einen Schlag, sogar im Rauschen des Meeres. Darum zählt noch eine Zahl: wie sicher es ist. DJoyride prüft für je sechzehn Schläge, wie oft wirklich ein Anschlag dorthin fällt, wo es einen erwartet. Nur wo das oft so ist, zieht es ein Stück an einem Schlagzeug entlang. Wo nicht, sagt es das und lässt den Schlag in Ruhe.

```stats
205 | Aufnahmen gemessen
74 | mit gleichmässigem Beat
16,5 | Stunden Musik
```

## Was man nicht weiss

Was ein Stück bedeutet. Ein Programm kann erkennen, dass ein Akkord dunkel ist. Dass er nach einer Beerdigung geschrieben wurde, kann es nicht erkennen. Dafür gibt es einen Menschen, der darüber gelesen hat, und was er schrieb, steht neben den Zahlen.

[^1]: Daniel P. W. Ellis: _Beat Tracking by Dynamic Programming_. Journal of New Music Research 36, 2007.
