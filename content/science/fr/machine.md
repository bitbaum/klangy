---
title: Ce qu’un programme peut entendre, et ce qu’il ne peut pas
summary: Taper dans les mains sur de la musique de danse est presque résolu. La tonalité, les chapitres et les drops ne le sont pas, et beaucoup des meilleurs programmes ne sont pas libres d’usage pour tout le monde.
date: 2026-12-31
---

Mettez un disque de techno et tapez dans vos mains. Vous tenez le temps en quelques secondes, et un programme aussi. Mettez maintenant un morceau de piano lent. Vous le trouvez encore. Le meilleur programme tape avec assurance, souvent au mauvais endroit.

La façon dont DJoyride mesure est décrite dans « Comment un programme écoute un enregistrement ». Ici, il s’agit de la qualité que la mesure peut atteindre.

## Taper dans les mains

Le meilleur programme pour les temps qui soit libre dans toutes ses parties date de 2024. Le test : des temps marqués à la main, 70 millièmes de seconde de marge, 100 est parfait. Sur 993 morceaux de dix genres de musique qu’il n’a jamais rencontrés à l’entraînement, il obtient 89,1 pour les temps et 78,3 pour le premier temps de la mesure.[^1]

```chart
kind: bar
title: Note sur 100 du meilleur programme libre pour les temps, par genre de musique
series Temps: Danse=98.2, Pop=95.8, Mélange=89.1, Classique=77.1
series Premier temps de la mesure: Danse=96.6, Pop=90.7, Mélange=78.3, Classique=66.3
```

Seuls les morceaux du mélange ont été tenus à l’écart de l’entraînement, les autres barres le flattent donc un peu. Sur 217 extraits choisis parce qu’ils sont difficiles, il tombe à 62,7. Une étude de 2026, pas encore relue par d’autres chercheurs, a trouvé qu’il n’y hésite pas : il marque les temps avec assurance, souvent sur une vraie frappe de piano, et à tort.[^2]

Deux programmes sans entraînement ont obtenu 57 et 69 sur les mêmes 993 morceaux.[^3] Ils devaient suivre la musique pendant qu’elle jouait, ce qui est plus difficile.

## Deux fois plus vite, ou deux fois moins

Un tempo faux est le plus souvent faux d’un facteur : le double, la moitié, le triple. Sur les 993 morceaux du mélange, trois programmes avaient raison à un tel facteur près environ 95 fois sur 100, et ne donnaient le tempo lui-même que 70 à 83 fois. Sur 664 extraits de musique de danse, un réseau de 2021 atteint 97,6 et 90,2.[^4]

## Tonalité, accords et chapitres

Sur 604 extraits de musique de danse, les meilleurs réseaux nomment la bonne tonalité pour 67,9 sur 100. Une méthode bien plus simple compare les douze notes d’un morceau à un motif fixe pour chaque tonalité. Avec des modèles réglés à la main pour la musique de danse, elle atteint 63,7. Avec des modèles faits pour la musique classique, elle atteint 33,6 sur les mêmes morceaux.[^5]

Les accords n’ont pas avancé depuis 2013.[^6] Sur 471 chansons pop et rock, quatre réseaux mettent tous le bon accord simple sur environ 83 pour cent de la durée jouée.[^7]

Pour les chapitres, la méthode classique écoute où le son change, et trouve 27,3 débuts de chapitre sur 100 dans des chansons pop, à une demi-seconde près. Une méthode qui préfère des chapitres de huit mesures en trouve 64,4, sans entraînement. Une même équipe a mesuré les deux.[^8]

Pour la montée et le drop, il existe deux articles.[^9] Nous n’avons pas pu ouvrir leurs résultats, et n’avons trouvé aucun programme prêt à l’emploi.

## Séparer et étirer

Séparer un enregistrement en batterie, basse, voix et le reste s’évalue en décibels, sur 50 chansons de test. Trois décibels de plus s’entendent nettement. Un programme atteint environ 9, là où un programme de 2019 atteignait environ 6.[^10]

Étirer change la vitesse d’un enregistrement et garde sa hauteur. Dans la seule grande étude d’écoute, avec 263 personnes et 42 529 évaluations, chaque méthode sonnait d’autant mieux que le changement était petit, et ralentir sonnait moins bien qu’accélérer.[^11] Pour les 8 pour cent dans un sens ou dans l’autre dont se sert un DJ, nous n’avons trouvé aucun test d’écoute publié.

## Libre à étudier, pas libre à utiliser

Ce qu’un programme entraîné a appris se trouve dans un fichier de nombres, ses poids. Beaucoup des meilleurs poids portent une licence non commerciale : tout le monde peut les étudier, personne ne peut les intégrer dans quelque chose qui rapporte de l’argent. DJoyride doit pouvoir gagner sa vie un jour, ces poids lui sont donc fermés.

Cela écarte l’outil qui fait depuis longtemps référence pour les temps[^12] et les grands modèles qui nomment le genre et l’humeur d’une musique.[^13] L’auteur du programme de séparation ci-dessus dit que la licence de ses poids n’est pas claire.[^10] Le programme pour les temps de 2024 est l’exception : sa petite version, 8 mégaoctets, perd environ un point.[^1]

Pour « sonne comme », un petit modèle aux poids libres a trouvé la bonne chanson parmi ses dix premières pour 47,5 descriptions sur 100, contre 31,7 pour un autre modèle libre.[^14] Seuls ses auteurs l’ont mesuré.

## Ce que DJoyride en fait

Aujourd’hui, DJoyride trouve les temps, les notes et les chapitres par le calcul, sans modèle entraîné. Les tests soutiennent trois de ses habitudes. La batterie va aussi vite que le morceau, deux fois moins vite ou deux fois plus : exactement le facteur que montrent les tests de tempo. DJoyride compare les douze notes de deux disques et ne se fie à aucun nom de tonalité, à raison, puisque le meilleur programme se trompe sur une tonalité sur trois. Sa basse joue une note qui sonne dans la musique dans 96 temps sur 100, et rien ne montre qu’un réseau d’accords fasse mieux.

Trois choses parlent contre nous. Pour les temps joués à la main, DJoyride utilise une méthode de 2007. Les tests laissent penser qu’un programme entraîné est nettement meilleur, surtout pour le premier temps de la mesure. Nos chapitres sont des fenêtres fixes de huit mesures, et la méthode qui a obtenu 64,4 laisse bouger les coupes. Et deux affirmations n’ont aucun test publié derrière elles. « Aucun enregistrement n’est plié de plus d’un cinquième de sa vitesse » repose sur nos propres oreilles. Combien de fois notre marque pour un drop est juste, personne ne l’a compté.

Ce qui en découle :

- Ensuite : faire tourner le petit programme pour les temps à côté de notre calcul, et moins se fier à un temps là où les deux ne sont pas d’accord.
- Ensuite : choisir entre le demi-tempo et le double d’après le motif de batterie que DJoyride mesure déjà.
- Ensuite : laisser bouger les coupes entre chapitres, avec une préférence pour huit mesures.
- Ensuite : pour accorder deux tempos, accélérer d’abord le disque le plus lent.
- Pas encore construit : un disque séparé en batterie, basse et voix propres, ce qui attend des poids clairement libres.

## Ce qu’on ne sait pas

Si un programme entraîné fait mieux qu’un tempo et un point de départ sur de la musique de danse. Aucun article ne les compare. Nous pouvons marquer la première mesure à la main dans nos 74 disques au beat régulier, et compter.

À partir de quel étirement un auditeur le remarque. Nous pouvons faire écouter 20 secondes de dix disques, de 2 à 20 pour cent plus vite et plus lentement, et demander lequel est intact.

Pour l’ambient, nous n’avons trouvé aucune étude sur les temps, et pour les drops aucun chiffre.

[^1]: [Foscarin, Schlüter, Widmer](https://arxiv.org/abs/2407.21658), ISMIR, 2024.

[^2]: [The SMC Blind Spot](https://arxiv.org/abs/2605.12287), prépublication arXiv, 2026.

[^3]: [Heydari, Cwitkowitz, Duan](https://arxiv.org/abs/2108.03576), ISMIR, 2021.

[^4]: [Musical Tempo Estimation Using a Multi-scale Network](https://ar5iv.labs.arxiv.org/html/2109.01607), prépublication arXiv, 2021.

[^5]: [Korzeniowski et Widmer](https://arxiv.org/abs/1706.02921), EUSIPCO, 2017.

[^6]: [Korzeniowski et Widmer](https://arxiv.org/abs/1612.05082), arXiv, 2016.

[^7]: [Park, Choi, Jeon, Kim, Park](https://arxiv.org/abs/1907.02698), ISMIR, 2019.

[^8]: [Marmoret, Cohen, Bimbot](https://arxiv.org/abs/2311.18604), prépublication arXiv, 2023.

[^9]: [Yadati, Larson, Liem, Hanjalic](https://zenodo.org/records/1417081), ISMIR, 2014.

[^10]: [Rouard, Massa, Défossez](https://github.com/adefossez/demucs), ICASSP et page du programme, 2023.

[^11]: [Roberts et Paliwal](https://ar5iv.arxiv.org/html/2006.00848), Journal of the Acoustical Society of America, 2020.

[^12]: [madmom](https://github.com/CPJKU/madmom), page du programme, consultée en 2026.

[^13]: [Li et al.](https://huggingface.co/m-a-p/MERT-v1-95M), ICLR, 2024.

[^14]: [vibe-embed](https://huggingface.co/Divi19/vibe-embed), page du modèle, consultée en 2026.
