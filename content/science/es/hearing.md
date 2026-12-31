---
title: Cómo oye un programa una grabación
summary: Pulsos, notas y color, medidos una vez en cada grabación. Y por qué importa saber cuándo no se sabe.
date: 2026-12-28
---

Antes de decir que dos piezas van juntas, DJoyride tiene que conocerlas. Cada grabación la escucha una vez un programa que apunta en números lo que ha oído.

## Lo que mide

- **Cuánto pasa:** con qué frecuencia y con qué fuerza cambia el sonido.
- **Color:** claro u oscuro, denso o fino, en doce números.
- **Notas:** cuánto suena cada una de las doce notas, en cada pulso. Eso dice más que el nombre de una tonalidad: muchas piezas dejan la suya, y algunas nunca la tuvieron.
- **Pulsos:** dónde caen, cuántos hacen un compás y si son regulares.
- **Volumen:** tal como lo pesa el oído, a lo largo de toda la pieza.

## Dos clases de tiempo

Una máquina lleva el tiempo con exactitud. Ahí un tempo y un punto de partida describen una pieza entera, y DJoyride busca esos dos números.

Una persona al piano no. El pulso espera antes de una nota alta y se apresura en una carrera. DJoyride sigue ese pulso de golpe en golpe, con un método que Daniel Ellis describió en 2007.[^1] De todas las maneras de poner pulsos en una pieza, toma la que cae en los golpes más fuertes y se mantiene más regular.

## Saber que no se sabe

Un programa siempre encuentra un pulso, hasta en el ruido del mar. Por eso importa otro número: lo seguro que está. DJoyride comprueba, de dieciséis en dieciséis pulsos, cuántas veces cae de verdad un golpe donde lo espera. Solo donde eso pasa a menudo lleva una pieza junto a una batería. Donde no, lo dice y deja el pulso en paz.

```stats
205 | grabaciones medidas
74 | con un ritmo regular
16,5 | horas de música
```

## Lo que no se sabe

Lo que significa una pieza. Un programa puede notar que un acorde es oscuro. No puede saber que se escribió después de un entierro. Para eso hay una persona que ha leído sobre ello, y lo que escribió está junto a los números.

[^1]: Daniel P. W. Ellis: _Beat Tracking by Dynamic Programming_. Journal of New Music Research 36, 2007.
