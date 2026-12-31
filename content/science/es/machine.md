---
title: Lo que un programa puede oír y lo que no
summary: Acompañar con palmas la música de baile está casi resuelto. La tonalidad, los capítulos y los drops no, y muchos de los mejores programas no son libres para que cualquiera los use.
date: 2026-12-31
---

Pon un disco de techno y acompáñalo con palmas. En unos segundos tienes el pulso, y un programa también. Ahora pon una pieza lenta de piano. Tú lo sigues encontrando. El mejor programa da palmas con firmeza, a menudo en el lugar equivocado.

Cómo mide DJoyride está en «Cómo oye un programa una grabación». Aquí se trata de lo bien que se puede medir.

## Acompañar con palmas

El mejor programa de pulsos que es libre en todas sus partes es de 2024. La prueba: pulsos marcados a mano, 70 milésimas de segundo de margen, 100 es perfecto. En 993 piezas de diez tipos de música que nunca encontró en su entrenamiento saca 89,1 en los pulsos y 78,3 en el primer tiempo del compás.[^1]

```chart
kind: bar
title: Puntuación sobre 100 del mejor programa libre de pulsos, por tipo de música
series Pulsos: Baile=98.2, Pop=95.8, Variada=89.1, Clásica=77.1
series Primer tiempo del compás: Baile=96.6, Pop=90.7, Variada=78.3, Clásica=66.3
```

Solo las piezas variadas se dejaron fuera del entrenamiento, así que las otras barras lo favorecen un poco. En 217 fragmentos elegidos por difíciles baja a 62,7. Un estudio de 2026, todavía sin revisar, encontró que ahí no está inseguro: marca los pulsos con firmeza, a menudo sobre un golpe real del piano, y mal.[^2]

Dos programas sin entrenamiento sacaron 57 y 69 en las mismas 993 piezas.[^3] Tenían que seguir la música mientras sonaba, que es más difícil.

## El doble de rápido, o la mitad

Un tempo equivocado casi siempre lo está por un factor: el doble, la mitad, el triple. En las 993 piezas variadas, tres programas acertaron salvo un factor así unas 95 veces de cada 100, y dieron el tempo mismo solo de 70 a 83 veces. En 664 muestras de música de baile, una red de 2021 llega a 97,6 y 90,2.[^4]

## Tonalidad, acordes y capítulos

En 604 muestras de música de baile, las mejores redes aciertan la tonalidad en 67,9 de cada 100. Un método mucho más sencillo compara las doce notas de un tema con un patrón fijo para cada tonalidad. Con patrones afinados a mano para música de baile llega a 63,7. Con patrones hechos para música clásica llega a 33,6 en los mismos temas.[^5]

Los acordes no avanzan desde 2013.[^6] En 471 canciones de pop y rock, cuatro redes pusieron todas el acorde sencillo correcto en cerca del 83 por ciento del tiempo de música.[^7]

Para los capítulos, el método clásico escucha dónde cambia el sonido, y encuentra 27,3 de cada 100 comienzos de capítulo en canciones pop con menos de medio segundo de error. Un método que prefiere capítulos de ocho compases encuentra 64,4, sin entrenamiento. Un mismo grupo midió los dos.[^8]

Para la subida y el drop existen dos artículos.[^9] No pudimos abrir sus resultados, y no encontramos ningún programa listo.

## Separar y estirar

Separar una grabación en batería, bajo, voz y el resto se puntúa en decibelios, con 50 canciones de prueba. Tres decibelios más se oyen con claridad. Un programa llega a unos 9, donde uno de 2019 llegaba a unos 6.[^10]

Estirar cambia la velocidad de una grabación y mantiene su altura. En el único estudio de escucha grande, con 263 personas y 42 529 valoraciones, todos los métodos sonaban mejor cuanto menor era el cambio, y frenar sonaba peor que acelerar.[^11] Para el 8 por ciento hacia arriba o hacia abajo que usa un DJ, no encontramos ninguna prueba de escucha publicada.

## Libres para estudiar, no libres para usar

Lo que un programa entrenado ha aprendido está en un archivo de números, sus pesos. Muchos de los mejores pesos llevan una licencia no comercial: cualquiera puede estudiarlos, nadie puede meterlos en algo que gane dinero. DJoyride tiene que poder ganarse la vida algún día, así que esos pesos le están cerrados.

Eso descarta la herramienta que desde hace años es el estándar para los pulsos[^12] y los grandes modelos que nombran el tipo y el ánimo de la música.[^13] El autor del programa de separación de más arriba dice que la licencia de sus pesos no está clara.[^10] El programa de pulsos de 2024 es la excepción: su versión pequeña, de 8 megabytes, pierde más o menos un punto.[^1]

Para el «suena como», un modelo pequeño con pesos libres encontró la canción correcta entre sus diez primeras en 47,5 de cada 100 descripciones, frente a 31,7 de otro modelo libre.[^14] Eso solo lo han medido quienes lo hicieron.

## Lo que DJoyride hace con ello

Hoy DJoyride saca los pulsos, las notas y los capítulos con cálculo, sin ningún modelo entrenado. Las pruebas respaldan tres de sus costumbres. La batería va a la velocidad de la pieza, a la mitad o al doble: justo el factor que muestran las pruebas de tempo. DJoyride compara las doce notas de dos discos y no se fía de ningún nombre de tonalidad, con razón, cuando el mejor programa falla una tonalidad de cada tres. Su bajo toca una nota que suena en la música en 96 de cada 100 pulsos, y de ninguna red de acordes se ha mostrado que lo supere.

Tres cosas van en nuestra contra. Para los pulsos tocados a mano DJoyride usa un método de 2007. Las pruebas sugieren que un programa entrenado es claramente mejor, sobre todo en el primer tiempo del compás. Nuestros capítulos son ventanas fijas de ocho compases, y el método que sacó 64,4 deja que los cortes se muevan. Y dos afirmaciones no tienen detrás ninguna prueba publicada. «Ninguna grabación se dobla más de un quinto de su velocidad» se apoya en nuestros propios oídos. Cuántas veces acierta nuestra marca de un drop, nadie lo ha contado.

Lo que se sigue de esto:

- Lo siguiente: poner el programa pequeño de pulsos al lado de nuestro cálculo, y fiarse menos de un pulso donde los dos no coinciden.
- Lo siguiente: elegir entre la mitad y el doble del tempo a partir del patrón de batería que DJoyride ya mide.
- Lo siguiente: dejar que los cortes entre capítulos se muevan, con preferencia por los ocho compases.
- Lo siguiente: para igualar dos tempos, acelerar primero el disco más lento.
- Aún sin construir: un disco separado en batería, bajo y voz limpios, que espera unos pesos claramente libres.

## Lo que no se sabe

Si un programa entrenado supera a un tempo y un punto de partida en la música de baile. Ningún artículo los compara. Podemos marcar a mano el primer compás en nuestros 74 discos de ritmo regular, y contar.

A partir de qué estiramiento lo nota un oyente. Podemos poner 20 segundos de diez discos entre un 2 y un 20 por ciento más rápidos y más lentos, y preguntar cuál está sin tocar.

Para la música ambient no encontramos ningún estudio sobre pulsos, y para los drops ningún número.

[^1]: [Foscarin, Schlüter, Widmer](https://arxiv.org/abs/2407.21658), ISMIR, 2024.

[^2]: [The SMC Blind Spot](https://arxiv.org/abs/2605.12287), prepublicación en arXiv, 2026.

[^3]: [Heydari, Cwitkowitz, Duan](https://arxiv.org/abs/2108.03576), ISMIR, 2021.

[^4]: [Musical Tempo Estimation Using a Multi-scale Network](https://ar5iv.labs.arxiv.org/html/2109.01607), prepublicación en arXiv, 2021.

[^5]: [Korzeniowski y Widmer](https://arxiv.org/abs/1706.02921), EUSIPCO, 2017.

[^6]: [Korzeniowski y Widmer](https://arxiv.org/abs/1612.05082), arXiv, 2016.

[^7]: [Park, Choi, Jeon, Kim, Park](https://arxiv.org/abs/1907.02698), ISMIR, 2019.

[^8]: [Marmoret, Cohen, Bimbot](https://arxiv.org/abs/2311.18604), prepublicación en arXiv, 2023.

[^9]: [Yadati, Larson, Liem, Hanjalic](https://zenodo.org/records/1417081), ISMIR, 2014.

[^10]: [Rouard, Massa, Défossez](https://github.com/adefossez/demucs), ICASSP y la página del propio programa, 2023.

[^11]: [Roberts y Paliwal](https://ar5iv.arxiv.org/html/2006.00848), Journal of the Acoustical Society of America, 2020.

[^12]: [madmom](https://github.com/CPJKU/madmom), la página del propio programa, leída en 2026.

[^13]: [Li et al.](https://huggingface.co/m-a-p/MERT-v1-95M), ICLR, 2024.

[^14]: [vibe-embed](https://huggingface.co/Divi19/vibe-embed), la página del propio modelo, leída en 2026.
