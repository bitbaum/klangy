---
title: Como um programa ouve uma gravação
summary: Tempos, notas e cor, medidos uma vez em cada gravação. E por que importa saber quando não se sabe.
date: 2026-12-28
---

Antes de dizer que duas peças combinam, o DJoyride precisa conhecê-las. Cada gravação é ouvida uma vez por um programa, que anota em números o que ouviu.

## O que ele mede

- **Quanta coisa acontece:** com que frequência e com que força o som muda.
- **Cor:** clara ou escura, densa ou fina, em doze números.
- **Notas:** quanto soa cada uma das doze notas, em cada tempo. Isso diz mais do que o nome de um tom: muitas peças saem do seu, e algumas nunca tiveram um.
- **Tempos:** onde caem, quantos fazem um compasso e se são regulares.
- **Volume:** como o ouvido o sente, ao longo da peça toda.

## Dois tipos de tempo

Uma máquina marca o tempo com exatidão. Aí um andamento e um ponto de partida descrevem uma peça inteira, e o DJoyride procura esses dois números.

Uma pessoa ao piano, não. O tempo espera antes de uma nota aguda e se apressa numa corrida. O DJoyride segue esse tempo de toque em toque, com um método que Daniel Ellis descreveu em 2007.[^1] De todas as maneiras de pôr tempos numa peça, ele pega a que cai nos toques mais fortes e fica mais regular.

## Saber que não se sabe

Um programa sempre encontra uma batida, até no barulho do mar. Por isso conta outro número: o quanto ele tem certeza. O DJoyride verifica, de dezesseis em dezesseis tempos, quantas vezes um toque cai mesmo onde ele espera. Só onde isso acontece muito ele leva uma peça junto com uma bateria. Onde não, ele diz isso e deixa o tempo em paz.

```stats
205 | gravações medidas
74 | com batida regular
16,5 | horas de música
```

## O que não se sabe

O que uma peça significa. Um programa consegue notar que um acorde é escuro. Não consegue saber que ele foi escrito depois de um enterro. Para isso há uma pessoa que leu sobre o assunto, e o que ela escreveu está ao lado dos números.

[^1]: Daniel P. W. Ellis: _Beat Tracking by Dynamic Programming_. Journal of New Music Research 36, 2007.
