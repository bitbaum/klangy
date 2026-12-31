---
title: Faire de la musique sans l’avoir apprise
summary: Ce dont les débutants ont besoin dans un outil de musique a été un peu étudié. Ce que les auditeurs et les tribunaux demandent à la musique faite par une machine est plus clair.
date: 2026-12-31
---

Quelqu’un qui n’a jamais pris de leçon ouvre un programme qui fait de la musique. Que doit-il se passer dans la première minute pour que cette personne reste ? Nous n’avons trouvé aucune étude qui l’ait mesuré. Les études commencent plus tard, une fois que les débutants jouent.

## Sonner juste ne suffit pas

Huit personnes, dont trois débutaient au piano, ont improvisé sur huit boutons de trois manières, jusqu’à trois minutes chaque fois.[^1] D’abord, les boutons étaient huit notes d’une même gamme, rien ne pouvait donc sonner faux. Puis un modèle entraîné jouait, quel que soit le bouton pressé. Enfin, les boutons guidaient le modèle.

```chart
kind: bar
title: Huit personnes, trois manières de jouer, évaluées de 1 à 5
series Plaisir à jouer: Gamme fixe=3.13, Modèle seul=3.75, Modèle guidé=4.38
series Sentiment de contrôle: Gamme fixe=4.63, Modèle seul=1.75, Modèle guidé=3.13
```

Sur la gamme fixe, les gens s’arrêtaient après 92,6 secondes en moyenne. Avec le modèle guidé, qui pouvait les surprendre, ils jouaient 144,1 secondes, et les huit l’ont préféré. Plusieurs se sont plaints que les mêmes appuis donnaient chaque fois des notes différentes. Huit personnes, c’est trop peu pour des statistiques, et nous n’avons trouvé aucune autre comparaison de ce genre.

## Guider, choisir, répéter, finir

Des débutants qui travaillaient avec un modèle de musique ont dit qu’il en faisait trop et ne faisait jamais deux fois la même chose. Des chercheurs les ont alors laissés faire une voix à la fois, régler à quel point le résultat reste proche d’un exemple, et comparer plusieurs versions. Avec 21 personnes, en une seule courte séance, cela a augmenté la confiance, le sentiment de contrôle et le sentiment que le morceau était le leur.[^2]

Dans quatre expériences, des gens qui pliaient du papier ou construisaient en Lego estimaient leur propre travail à peu près autant que celui d’un expert, mais seulement s’ils l’avaient fini.[^3] Pour la musique, personne ne l’a mesuré.

## Du rythme à partir d’une seule règle

Répartissez trois coups aussi régulièrement que possible sur huit pas et vous obtenez le tresillo, un rythme de Cuba. Un article de mathématiques dresse la liste de plus de 40 rythmes traditionnels que donne cette seule règle.[^4] La célèbre clave de son n’en fait pas partie, et rien ne montre que les auditeurs préfèrent la régularité.

La syncope, ce sont des coups qui tombent à côté des temps principaux. 66 personnes ont évalué 50 motifs de batterie funk. Elles avaient le plus envie de bouger quand une part moyenne des coups était syncopée, ni peu ni beaucoup.[^5]

## Ce que disent les auditeurs

Dans une enquête auprès de 9 000 adultes dans 8 pays, 97 sur 100 ne savaient pas distinguer des morceaux entièrement générés de morceaux humains, et 80 sur 100 voulaient que cette musique soit étiquetée.[^6] Le service de streaming qui a payé l’enquête vend un tel étiquetage.

Dans trois expériences, les gens aimaient moins une musique quand ils pensaient qu’une machine l’avait composée : nettement pour des morceaux classiques, pas du tout pour la musique électronique.[^7]

## Ce que disent les tribunaux

État au 31 décembre 2026 :

- Juin 2024 : l’industrie américaine du disque a attaqué en justice les générateurs de chansons Suno et Udio, pour trois grandes maisons de disques.
- 25 novembre 2025 : l’une d’elles, Warner, a conclu un accord avec Suno.[^8]
- 2 juillet 2026 : la presse spécialisée a rapporté qu’un juge de New York avait maintenu la plainte de Sony contre Udio à 333 œuvres et en avait refusé 30 442 de plus.[^9]
- 31 juillet 2026 : le Regional Court Munich I a largement donné raison à la GEMA, la société allemande des droits des compositeurs, contre Suno. Six œuvres pouvaient être tirées de ses modèles encore et encore. Le tribunal a appelé cela de la copie et a tenu l’entreprise pour responsable, pas ses utilisateurs. C’est le récit que le tribunal fait lui-même de son jugement, qui n’est pas définitif.[^10]

Nous n’avons trouvé aucune décision américaine sur le fair use, la règle qui, là-bas, permet certains usages sans autorisation. Cela ne prouve pas qu’il n’y en a pas. Ceci n’est pas un conseil juridique.

## Quels modèles une application peut porter

DJoyride doit pouvoir gagner sa vie un jour, et nous voulons dire à partir de quoi il a appris. Chaque grand générateur échoue sur l’un des deux points. Le modèle entraîné MusicGen, jusqu’à 3,3 milliards de nombres appris, ne peut être utilisé dans rien qui rapporte de l’argent.[^11] ACE-Step chante sous une licence qui permet tout usage, mais sa page ne dit pas sur quoi il a été entraîné.[^12] Les générateurs commerciaux sont fermés.

Dans DDSP, au contraire, un petit réseau guide une fabrication de son ordinaire, si bien qu’une ligne chantée devient un violon tandis que la hauteur et le volume restent sous contrôle. Son code peut servir à tout.[^13] De tels modèles tournaient dans un navigateur en 2021.[^14] Nous n’avons pas vérifié la licence des instruments déjà entraînés.

## Ce que DJoyride en fait

DJoyride fait sa musique par des règles et ne contient aucun modèle générateur, comme le décrivent deux autres articles ici.

La recherche soutient trois choses : chaque partie peut être ouverte et changée, il en sort un morceau entier avec une fin, et DJoyride peut dire d’où tout vient.

Elle parle aussi contre nous. Nous avons écrit que DJoyride surprend rarement, et dans l’étude aux huit boutons, la manière qui ne pouvait pas surprendre est celle qu’on a jouée le moins longtemps. Notre exemple, la Lettre à Élise en tango, est le genre de musique que les auditeurs rabaissent le plus dès qu’ils croient qu’une machine l’a faite. Et rien ne mesure si nos quatorze beats vous font bouger.

Ce qui en découle :

- Ensuite : deux ou trois versions de chaque partie, à choisir à l’oreille.
- Ensuite : « encore, à l’identique » à côté de « un autre », pour que le même morceau puisse revenir.
- Ensuite : un seul réglage, de plus droit à plus à contretemps, placé au milieu.
- Pas encore construit : des coups répartis régulièrement autour d’un anneau, avec le nom du rythme.
- Pas encore construit : une étiquette sur chaque morceau, qui dit de quoi il est fait et ce que vous avez changé.
- Pas encore construit : un petit modèle entraîné qui donne aux notes des règles le son d’un vrai instrument.

## Ce qu’on ne sait pas

Ce qui se passe dans la première minute d’un débutant : nous n’avons trouvé aucune étude là-dessus, ni aucune étude contrôlée des outils pour débutants les plus connus. Nous n’avons cherché que brièvement, il se peut donc que nous en ayons manqué. Personne n’a mesuré si les gens disent d’un morceau venu d’un outil à règles qu’il est le leur. Les études sur les étiquettes ont testé des mots comme « fait par une machine », pas une étiquette qui nomme la source et votre propre part.

DJoyride pourrait mesurer le premier point lui-même : le temps entre l’ouverture de la page et le premier son, puis le premier morceau gardé.

[^1]: [Donahue, Simon et Dieleman](https://arxiv.org/abs/1810.05246), ACM Intelligent User Interfaces, 2019.

[^2]: [Louie, Coenen, Huang, Terry et Cai](https://doi.org/10.1145/3313831.3376739), CHI, 2020.

[^3]: [Norton, Mochon et Ariely](https://doi.org/10.1016/j.jcps.2011.08.002), Journal of Consumer Psychology, 2012.

[^4]: [Demaine et al.](https://arxiv.org/abs/0705.4085), arXiv, 2007.

[^5]: [Witek, Clarke, Wallentin, Kringelbach et Vuust](https://doi.org/10.1371/journal.pone.0094446), PLOS ONE, 2014.

[^6]: [Deezer et Ipsos](https://newsroom-deezer.com/2025/11/deezer-ipsos-survey-ai-music/), communiqué de presse, 2025.

[^7]: [Shank, Stefanik, Stuhlsatz, Kacirek et Belfi](https://doi.org/10.1037/xap0000447), Journal of Experimental Psychology: Applied, 2023.

[^8]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/warner-music-group-settles-with-suno/), presse spécialisée, 2025.

[^9]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/sony-music-denied-bid-to-add-30k-recordings-to-its-udio-lawsuit/), presse spécialisée, 2026.

[^10]: [Regional Court Munich I](https://www.justiz.bayern.de/gerichte-und-behoerden/landgericht/muenchen-1/presse/2026/16.php), communiqué de presse 16/2026, 2026.

[^11]: [Copet et al.](https://arxiv.org/abs/2306.05284), NeurIPS, 2023.

[^12]: [ACE-Step](https://github.com/ace-step/ACE-Step), page du projet, 2026.

[^13]: [Engel, Hantrakul, Gu et Roberts](https://arxiv.org/abs/2001.04643), arXiv, 2020.

[^14]: Carney, Li, Toh, Yu et Engel, atelier HAI-GEN à IUI, 2021.
