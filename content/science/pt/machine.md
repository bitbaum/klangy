---
title: O que um programa consegue e não consegue ouvir
summary: Bater palmas junto com música de dança está quase resolvido. Tom, capítulos e drops, não, e muitos dos melhores programas não são livres para todo mundo usar.
date: 2026-12-31
---

Ponha um disco de techno e bata palmas junto. Você pega a batida em segundos, e um programa também. Agora ponha uma peça lenta de piano. Você ainda a encontra. O melhor programa bate palmas com firmeza, muitas vezes no lugar errado.

Como o DJoyride mede está em “Como um programa ouve uma gravação”. Aqui se trata de quão boa a medição pode ser.

## Bater palmas junto

O melhor programa de batida que é livre em todas as suas partes é de 2024. O teste: tempos marcados à mão, 70 milésimos de segundo de folga, 100 é perfeito. Em 993 peças de dez tipos de música que ele nunca encontrou no treino, ele marca 89,1 nos tempos e 78,3 no primeiro tempo do compasso.[^1]

```chart
kind: bar
title: Pontuação em 100 do melhor programa de batida livre, por tipo de música
series Tempos: Dança=98.2, Pop=95.8, Misto=89.1, Clássica=77.1
series Primeiro tempo do compasso: Dança=96.6, Pop=90.7, Misto=78.3, Clássica=66.3
```

Só as peças mistas ficaram fora do treino, então as outras barras o favorecem um pouco. Em 217 trechos escolhidos por serem difíceis, ele cai para 62,7. Um estudo de 2026, ainda não revisado, constatou que ali ele não fica inseguro: marca os tempos com firmeza, muitas vezes num toque de piano de verdade, e errado.[^2]

Dois programas sem treino marcaram 57 e 69 nas mesmas 993 peças.[^3] Eles tinham de seguir a música enquanto ela tocava, o que é mais difícil.

## O dobro da velocidade, ou a metade

Um andamento errado quase sempre erra por um fator: o dobro, a metade, o triplo. Nas 993 peças mistas, três programas acertaram, aceitando um fator desses, cerca de 95 vezes em 100, e disseram o andamento exato só de 70 a 83 vezes. Em 664 amostras de música de dança, uma rede de 2021 chega a 97,6 e 90,2.[^4]

## Tom, acordes e capítulos

Em 604 amostras de música de dança, as melhores redes dizem o tom certo em 67,9 de cada 100. Um método muito mais simples compara as doze notas de uma faixa com um padrão fixo para cada tom. Com padrões regulados à mão para música de dança ele chega a 63,7. Com padrões feitos para música clássica chega a 33,6 nas mesmas faixas.[^5]

Os acordes estão parados desde 2013.[^6] Em 471 canções de pop e rock, quatro redes puseram, todas, o acorde simples certo em cerca de 83 por cento do tempo de música.[^7]

Para os capítulos, o método clássico procura onde o som muda, e encontra 27,3 de cada 100 começos de capítulo em canções pop com até meio segundo de erro. Um método que prefere capítulos de oito compassos encontra 64,4, sem treino. Um mesmo grupo mediu os dois.[^8]

Para build-up e drop existem dois artigos.[^9] Não conseguimos abrir os resultados deles, e não encontramos nenhum programa pronto.

## Separar e esticar

Separar uma gravação em bateria, baixo, voz e o resto é pontuado em decibéis, em 50 canções de teste. Três decibéis a mais se ouvem claramente. Um programa chega a cerca de 9, onde um de 2019 chegava a cerca de 6.[^10]

Esticar muda a velocidade de uma gravação e mantém a altura das notas. No único grande estudo de escuta, com 263 pessoas e 42.529 avaliações, todo método soou melhor quanto menor a mudança, e desacelerar soou pior do que acelerar.[^11] Para os 8 por cento para cada lado que um DJ usa, não encontramos nenhum teste de escuta publicado.

## Livre para estudar, não para usar

O que um programa treinado aprendeu fica num arquivo de números, os seus pesos. Muitos dos melhores pesos têm uma licença não comercial: qualquer um pode estudá-los, ninguém pode colocá-los em algo que ganhe dinheiro. O DJoyride precisa poder se sustentar um dia, então esses pesos estão fechados para ele.

Isso exclui a ferramenta que há muito tempo é o padrão para batidas[^12] e os grandes modelos que dizem o tipo e o clima da música.[^13] O autor do programa de separação acima diz que a licença dos pesos dele não é clara.[^10] O programa de batida de 2024 é a exceção: a versão pequena, de 8 megabytes, perde cerca de um ponto.[^1]

Para o “soa como”, um modelo pequeno com pesos livres encontrou a canção certa entre as dez primeiras em 47,5 de cada 100 descrições, contra 31,7 de outro modelo livre.[^14] Só quem o fez mediu isso.

## O que o DJoyride faz com isso

Hoje o DJoyride descobre tempos, notas e capítulos fazendo contas, sem nenhum modelo treinado. Os testes apoiam três dos seus hábitos. A bateria anda na velocidade da peça, na metade ou no dobro: justamente o fator que os testes de andamento mostram. O DJoyride compara as doze notas de dois discos e não confia em nenhum nome de tom, com razão, quando o melhor programa erra um tom em cada três. O baixo dele toca uma nota que soa na música em 96 de cada 100 tempos, e não se mostrou que alguma rede de acordes supere isso.

Três coisas vão contra nós. Para tempos tocados à mão, o DJoyride usa um método de 2007. Os testes sugerem que um programa treinado é claramente melhor, principalmente no primeiro tempo do compasso. Nossos capítulos são janelas fixas de oito compassos, e o método que marcou 64,4 deixa os cortes se moverem. E duas afirmações não têm nenhum teste publicado por trás. “Nenhuma gravação é dobrada em mais de um quinto da sua velocidade” se apoia nos nossos próprios ouvidos. Quantas vezes a nossa marca de um drop está certa, ninguém contou.

O que decorre disso:

- A seguir: rodar o pequeno programa de batida ao lado das nossas contas, e confiar menos num tempo onde os dois discordam.
- A seguir: escolher entre a metade e o dobro do andamento a partir do padrão de bateria que o DJoyride já mede.
- A seguir: deixar os cortes dos capítulos se moverem, com preferência por oito compassos.
- A seguir: para igualar dois andamentos, primeiro acelerar o disco mais lento.
- Ainda não construído: um disco separado em bateria, baixo e voz limpos, o que espera por pesos claramente livres.

## O que não se sabe

Se um programa treinado ganha de um andamento e um ponto de partida na música de dança. Nenhum artigo compara os dois. Podemos marcar à mão o primeiro compasso nos nossos 74 discos de batida regular, e contar.

A partir de quanto um ouvinte percebe que uma gravação foi esticada. Podemos tocar 20 segundos de dez discos de 2 a 20 por cento mais rápido e mais devagar, e perguntar qual está intocado.

Para música ambient não encontramos nenhum estudo de batida, e para drops, nenhum número.

[^1]: [Foscarin, Schlüter, Widmer](https://arxiv.org/abs/2407.21658), ISMIR, 2024.

[^2]: [The SMC Blind Spot](https://arxiv.org/abs/2605.12287), preprint no arXiv, 2026.

[^3]: [Heydari, Cwitkowitz, Duan](https://arxiv.org/abs/2108.03576), ISMIR, 2021.

[^4]: [Musical Tempo Estimation Using a Multi-scale Network](https://ar5iv.labs.arxiv.org/html/2109.01607), preprint no arXiv, 2021.

[^5]: [Korzeniowski e Widmer](https://arxiv.org/abs/1706.02921), EUSIPCO, 2017.

[^6]: [Korzeniowski e Widmer](https://arxiv.org/abs/1612.05082), arXiv, 2016.

[^7]: [Park, Choi, Jeon, Kim, Park](https://arxiv.org/abs/1907.02698), ISMIR, 2019.

[^8]: [Marmoret, Cohen, Bimbot](https://arxiv.org/abs/2311.18604), preprint no arXiv, 2023.

[^9]: [Yadati, Larson, Liem, Hanjalic](https://zenodo.org/records/1417081), ISMIR, 2014.

[^10]: [Rouard, Massa, Défossez](https://github.com/adefossez/demucs), ICASSP e página do próprio programa, 2023.

[^11]: [Roberts e Paliwal](https://ar5iv.arxiv.org/html/2006.00848), Journal of the Acoustical Society of America, 2020.

[^12]: [madmom](https://github.com/CPJKU/madmom), página do próprio programa, lida em 2026.

[^13]: [Li et al.](https://huggingface.co/m-a-p/MERT-v1-95M), ICLR, 2024.

[^14]: [vibe-embed](https://huggingface.co/Divi19/vibe-embed), página do próprio modelo, lida em 2026.
