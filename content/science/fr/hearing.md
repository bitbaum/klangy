---
title: Comment un programme écoute un enregistrement
summary: Temps, notes et couleur, mesurés une fois pour chaque enregistrement. Et pourquoi il importe de savoir quand on ne sait pas.
date: 2026-12-28
---

Avant de pouvoir dire que deux morceaux vont ensemble, DJoyride doit les connaître. Chaque enregistrement est écouté une fois, par un programme qui note en chiffres ce qu’il a entendu.

## Ce qu’il mesure

- **Combien il se passe de choses :** à quel point et à quelle fréquence le son change.
- **La couleur :** claire ou sombre, dense ou mince, en douze nombres.
- **Les notes :** la force de chacune des douze notes, à chaque temps. Cela en dit plus que le nom d’une tonalité : beaucoup de morceaux quittent la leur, et certains n’en ont jamais eu.
- **Les temps :** où ils tombent, combien font une mesure, et s’ils sont réguliers.
- **Le volume :** tel que l’oreille le pèse, tout au long du morceau.

## Deux sortes de temps

Une machine tient le temps exactement. Un tempo et un point de départ décrivent alors tout le morceau, et DJoyride cherche ces deux nombres.

Quelqu’un au piano, non. Le temps attend avant une note haute et se presse dans un trait. DJoyride suit un tel temps de frappe en frappe, avec une méthode décrite par Daniel Ellis en 2007.[^1] De toutes les façons de poser des temps dans un morceau, il prend celle qui tombe sur les frappes les plus fortes et reste la plus régulière.

## Savoir qu’on ne sait pas

Un programme trouve toujours un temps, même dans le bruit de la mer. Un autre nombre compte donc : à quel point il est sûr. DJoyride vérifie, par groupes de seize temps, combien de fois une frappe tombe vraiment là où il l’attend. C’est seulement quand c’est souvent le cas qu’il entraîne un morceau avec une batterie. Sinon, il le dit et laisse le temps tranquille.

```stats
205 | enregistrements mesurés
74 | avec un beat régulier
16,5 | heures de musique
```

## Ce qu’on ne sait pas

Ce qu’un morceau veut dire. Un programme peut reconnaître qu’un accord est sombre. Il ne peut pas savoir qu’il a été écrit après un enterrement. Pour cela, il y a une personne qui l’a lu quelque part, et ce qu’elle a écrit se trouve à côté des chiffres.

[^1]: Daniel P. W. Ellis : _Beat Tracking by Dynamic Programming_. Journal of New Music Research 36, 2007.
