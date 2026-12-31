---
title: Une heure sur la piste
summary: Comment un set entier est prévu à partir d’une phrase.
date: 2026-12-28
try: Un set DJ d’une heure pour un club techno
---

« Un set DJ d’une heure pour un club techno. » Une playlist répondrait par une heure de techno. Un set est autre chose. C’est un tout, avec un début, un sommet et une fin.

## La forme d’une nuit

DJoyride connaît quatre formes : les gens arrivent, la piste est pleine, les derniers rentrent, et une nuit entière du début à la fin. Chacune est une courbe qui dit à quel point la salle doit être éveillée. Voici celle d’une nuit entière :

```chart
kind: line
title: À quel point la salle doit être éveillée, du début du set à la fin
series Une nuit entière: 0%=20, 10%=22, 20%=28, 30%=51, 40%=63, 50%=62, 60%=79, 70%=100, 80%=86, 90%=59, 100%=25
```

Elle monte, respire, atteint son sommet aux deux tiers et se pose en douceur.

## Pourquoi pas simplement l’un après l’autre

Si l’on prend toujours le meilleur disque suivant, les bons sont vite partis et les passages difficiles s’entassent à la fin. DJoyride laisse donc grandir beaucoup d’ordres côte à côte. Après chaque pas, il garde les seize meilleurs et laisse tomber le reste. En informatique, cela s’appelle une recherche en faisceau. Ce qui compte :

- si chaque disque est proche de la courbe,
- si les beats de deux voisins marchent au pas,
- de combien le tempo saute, car une salle sent chaque saut,
- si un disque est vraiment ce qui était demandé.

Pour le club techno, cela a donné 18 disques, avec 16 passages sur 17 au pas. Cela prend une fraction de seconde.

## Quand il n’y en a pas assez

Neuf de nos enregistrements sont de la techno. Cela ne fait pas une heure. D’autres, qui s’en approchent, viennent donc aider, et DJoyride dit combien sont vraiment ce que vous avez demandé.

## Ce qu’on ne sait pas

Si la courbe est juste. Elle suit la façon dont les DJ décrivent leurs nuits, et non une mesure dans des salles pleines. Nous aimerions la mesurer.
