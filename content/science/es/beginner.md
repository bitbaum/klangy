---
title: Hacer música sin haberlo aprendido
summary: Lo que los principiantes necesitan de una herramienta de música se ha estudiado un poco. Lo que los oyentes y los tribunales piden a la música hecha por máquinas está más claro.
date: 2026-12-31
---

Alguien que nunca tuvo una clase abre un programa que hace música. ¿Qué tiene que pasar en el primer minuto para que se quede? No encontramos ningún estudio que lo midiera. Los estudios empiezan más tarde, cuando los principiantes ya están tocando.

## Sonar bien no basta

Ocho personas, tres de ellas nuevas en el piano, improvisaron con ocho botones de tres maneras, hasta tres minutos cada una.[^1] Primero los botones eran ocho notas de una escala, así que nada podía sonar mal. Después tocaba un modelo entrenado, pulsaran lo que pulsaran. Por último, los botones dirigían el modelo.

```chart
kind: bar
title: Ocho personas, tres maneras de tocar, puntuadas de 1 a 5
series Disfrutaron tocando: Escala fija=3.13, Modelo solo=3.75, Modelo dirigido=4.38
series Sintieron que tenían el control: Escala fija=4.63, Modelo solo=1.75, Modelo dirigido=3.13
```

Con la escala fija la gente paraba a los 92,6 segundos de media. Con el modelo dirigido, que podía sorprenderla, tocaba 144,1 segundos, y las ocho personas lo prefirieron. Varias se quejaron de que las mismas pulsaciones daban notas distintas cada vez. Ocho personas son muy pocas para la estadística, y no encontramos ninguna otra comparación así.

## Dirigir, elegir, repetir, terminar

Unos principiantes que trabajaban con un modelo de música dijeron que hacía demasiado y que nunca hacía lo mismo dos veces. Los investigadores les dejaron entonces hacer una voz cada vez, fijar cuánto se acerca el resultado a un ejemplo, y comparar varias versiones. Con 21 personas, en una sola sesión corta, eso aumentó la confianza, la sensación de control y la sensación de que la pieza era suya.[^2]

En cuatro experimentos, la gente que doblaba papel o construía con Lego valoraba su propio trabajo casi tanto como el de un experto, pero solo si lo terminaba.[^3] En la música nadie lo ha medido.

## Ritmo a partir de una sola regla

Reparte tres golpes de la manera más regular posible en ocho pasos y te sale el tresillo, un ritmo de Cuba. Un artículo de matemáticas enumera más de 40 ritmos tradicionales que da esta única regla.[^4] La conocida clave de son no está entre ellos, y nada muestra que los oyentes prefieran la regularidad.

Síncopa quiere decir golpes que caen al lado de los tiempos principales. 66 personas valoraron 50 patrones de batería de funk. Tenían más ganas de moverse cuando una parte mediana de los golpes era sincopada, ni pocos ni muchos.[^5]

## Lo que dicen los oyentes

En una encuesta a 9000 adultos de 8 países, 97 de cada 100 no supieron distinguir temas generados por completo de temas humanos, y 80 de cada 100 querían que esa música llevara una etiqueta.[^6] El servicio de streaming que pagó la encuesta vende ese etiquetado.

En tres experimentos a la gente le gustó menos la música cuando creía que la había compuesto una máquina: claramente con piezas clásicas, nada con música electrónica.[^7]

## Lo que dicen los tribunales

A 31 de diciembre de 2026:

- Junio de 2024: la industria discográfica estadounidense demandó a los generadores de canciones Suno y Udio en nombre de tres grandes discográficas.
- 25 de noviembre de 2025: una de ellas, Warner, llegó a un acuerdo con Suno.[^8]
- 2 de julio de 2026: la prensa especializada informó de que un juez de Nueva York había mantenido el caso de Sony contra Udio en 333 obras y había rechazado 30 442 más.[^9]
- 31 de julio de 2026: el tribunal Regional Court Munich I dio en gran parte la razón a GEMA, la sociedad alemana de derechos de los compositores, frente a Suno. Seis obras se podían sacar de sus modelos una y otra vez. El tribunal llamó a eso copiar e hizo responsable a la empresa, no a sus usuarios. Esta es la versión que el propio tribunal da de su sentencia, que no es firme.[^10]

No encontramos ninguna resolución estadounidense sobre el fair use, la regla que allí permite cierto uso sin permiso. Eso no prueba que no haya ninguna. Esto no es asesoramiento jurídico.

## Qué modelos puede llevar una aplicación

DJoyride tiene que poder ganarse la vida algún día, y queremos decir de qué aprendió. Cada gran generador falla en una de las dos cosas. El modelo entrenado MusicGen, de hasta 3300 millones de números aprendidos, no se puede usar en nada que gane dinero.[^11] ACE-Step canta bajo una licencia que permite cualquier uso, pero su página no dice con qué se entrenó.[^12] Los generadores comerciales están cerrados.

En DDSP, en cambio, una red pequeña dirige una manera corriente de producir sonido, de modo que una melodía cantada se convierte en un violín mientras la altura y el volumen siguen bajo control. Su código se puede usar para cualquier cosa.[^13] Modelos así funcionaban en un navegador en 2021.[^14] No comprobamos la licencia de los instrumentos ya entrenados.

## Lo que DJoyride hace con ello

DJoyride hace su música con reglas y no lleva ningún modelo generador, como describen otros dos artículos de aquí.

La investigación respalda tres cosas: cada parte se puede abrir y cambiar, sale una pieza entera con un final, y DJoyride puede decir de dónde viene todo.

También va en nuestra contra. Escribimos que DJoyride rara vez sorprende, y en el estudio de los ocho botones la manera que no podía sorprender fue la que menos tiempo se tocó. Nuestro ejemplo, Para Elisa como un tango, es el tipo de música que los oyentes más rebajan en cuanto creen que la hizo una máquina. Y nada mide si nuestros catorce ritmos de batería te hacen mover.

Lo que se sigue de esto:

- Lo siguiente: dos o tres versiones de cada parte, para elegir de oído.
- Lo siguiente: «otra vez, igual» al lado de «otro», para que la misma pieza pueda volver.
- Lo siguiente: un mando que va de más recto a más a contratiempo, puesto en el medio.
- Aún sin construir: golpes repartidos con regularidad alrededor de un anillo, con el nombre del ritmo.
- Aún sin construir: una etiqueta en cada pieza que diga de qué se hizo y qué cambiaste tú.
- Aún sin construir: un modelo aprendido pequeño que da a las notas de las reglas el sonido de un instrumento real.

## Lo que no se sabe

Qué pasa en el primer minuto de un principiante: no encontramos ningún estudio sobre eso, ni ningún estudio controlado de las herramientas para principiantes más conocidas. Buscamos solo un rato, así que puede que se nos haya escapado alguno. Nadie ha medido si la gente llama suya una pieza hecha con una herramienta de reglas. Los estudios sobre etiquetas probaron palabras como «hecho por una máquina», no una etiqueta que nombre la fuente y tu propia parte.

Lo primero lo podría medir DJoyride por su cuenta: el tiempo desde que se abre la página hasta el primer sonido, y hasta la primera pieza guardada.

[^1]: [Donahue, Simon y Dieleman](https://arxiv.org/abs/1810.05246), ACM Intelligent User Interfaces, 2019.

[^2]: [Louie, Coenen, Huang, Terry y Cai](https://doi.org/10.1145/3313831.3376739), CHI, 2020.

[^3]: [Norton, Mochon y Ariely](https://doi.org/10.1016/j.jcps.2011.08.002), Journal of Consumer Psychology, 2012.

[^4]: [Demaine et al.](https://arxiv.org/abs/0705.4085), arXiv, 2007.

[^5]: [Witek, Clarke, Wallentin, Kringelbach y Vuust](https://doi.org/10.1371/journal.pone.0094446), PLOS ONE, 2014.

[^6]: [Deezer e Ipsos](https://newsroom-deezer.com/2025/11/deezer-ipsos-survey-ai-music/), nota de prensa, 2025.

[^7]: [Shank, Stefanik, Stuhlsatz, Kacirek y Belfi](https://doi.org/10.1037/xap0000447), Journal of Experimental Psychology: Applied, 2023.

[^8]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/warner-music-group-settles-with-suno/), prensa especializada, 2025.

[^9]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/sony-music-denied-bid-to-add-30k-recordings-to-its-udio-lawsuit/), prensa especializada, 2026.

[^10]: [Regional Court Munich I](https://www.justiz.bayern.de/gerichte-und-behoerden/landgericht/muenchen-1/presse/2026/16.php), nota de prensa 16/2026, 2026.

[^11]: [Copet et al.](https://arxiv.org/abs/2306.05284), NeurIPS, 2023.

[^12]: [ACE-Step](https://github.com/ace-step/ACE-Step), página del proyecto, 2026.

[^13]: [Engel, Hantrakul, Gu y Roberts](https://arxiv.org/abs/2001.04643), arXiv, 2020.

[^14]: Carney, Li, Toh, Yu y Engel, taller HAI-GEN en IUI, 2021.
