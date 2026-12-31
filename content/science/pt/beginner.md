---
title: Fazer música sem ter aprendido
summary: O que iniciantes precisam de uma ferramenta de música foi pouco estudado. O que ouvintes e tribunais pedem da música feita por máquina é mais claro.
date: 2026-12-31
---

Alguém que nunca teve uma aula abre um programa que faz música. O que precisa acontecer no primeiro minuto para que essa pessoa fique? Não encontramos nenhum estudo que tenha medido isso. Os estudos começam depois, quando os iniciantes já estão tocando.

## Soar certo não basta

Oito pessoas, três delas novas no piano, improvisaram em oito botões de três jeitos, até três minutos em cada um.[^1] Primeiro os botões eram oito notas de uma escala, então nada podia soar errado. Depois um modelo treinado tocava, não importava o que elas apertassem. Por último, os botões conduziam o modelo.

```chart
kind: bar
title: Oito pessoas, três jeitos de tocar, pontuados de 1 a 5
series Gostou de tocar: Escala fixa=3.13, Só o modelo=3.75, Modelo conduzido=4.38
series Sentiu controle: Escala fixa=4.63, Só o modelo=1.75, Modelo conduzido=3.13
```

Na escala fixa as pessoas pararam depois de 92,6 segundos em média. Com o modelo conduzido, que podia surpreendê-las, tocaram por 144,1 segundos, e as oito o preferiram. Várias reclamaram que os mesmos toques davam notas diferentes a cada vez. Oito pessoas são poucas para estatística, e não encontramos outra comparação assim.

## Conduzir, escolher, repetir, terminar

Iniciantes que trabalhavam com um modelo de música disseram que ele fazia demais e nunca fazia a mesma coisa duas vezes. Os pesquisadores então deixaram que eles fizessem uma voz de cada vez, definissem o quanto o resultado fica perto de um exemplo e comparassem várias versões. Com 21 pessoas, numa única sessão curta, isso aumentou a confiança, a sensação de controle e a sensação de que a peça era delas.[^2]

Em quatro experimentos, pessoas que dobraram papel ou montaram Lego deram ao próprio trabalho quase o mesmo valor que ao de um especialista, mas só se o terminaram.[^3] Para a música ninguém mediu isso.

## Ritmo a partir de uma regra

Espalhe três toques do jeito mais regular possível por oito passos e você tem o tresillo, um ritmo de Cuba. Um artigo de matemática lista mais de 40 ritmos tradicionais que essa única regra dá.[^4] A conhecida clave de son não está entre eles, e nada mostra que os ouvintes prefiram a regularidade.

Síncope quer dizer toques que caem ao lado dos tempos principais. 66 pessoas avaliaram 50 padrões de bateria de funk. Elas tiveram mais vontade de se mexer quando uma parte média dos toques era sincopada, nem poucos nem muitos.[^5]

## O que os ouvintes dizem

Numa pesquisa com 9.000 adultos em 8 países, 97 de cada 100 não conseguiram distinguir faixas totalmente geradas de faixas humanas, e 80 de cada 100 queriam que essa música fosse rotulada.[^6] O serviço de streaming que pagou a pesquisa vende essa rotulagem.

Em três experimentos as pessoas gostaram menos de uma música quando achavam que uma máquina a tinha composto: claramente no caso de peças clássicas, nada no caso de música eletrônica.[^7]

## O que os tribunais dizem

Em 31 de dezembro de 2026:

- Junho de 2024: a indústria fonográfica americana processou os geradores de canções Suno e Udio em nome de três grandes gravadoras.
- 25 de novembro de 2025: uma delas, a Warner, fez acordo com a Suno.[^8]
- 2 de julho de 2026: a imprensa especializada noticiou que um juiz de Nova York tinha mantido o processo da Sony contra a Udio em 333 obras e recusado mais 30.442.[^9]
- 31 de julho de 2026: o Landgericht München I, tribunal regional de Munique, deu razão em grande parte à GEMA, a sociedade alemã de direitos dos compositores, contra a Suno. Seis obras podiam ser tiradas dos modelos dela de novo e de novo. O tribunal chamou isso de cópia e responsabilizou a empresa, não os usuários. Este é o relato do próprio tribunal sobre a sua sentença, que não é definitiva.[^10]

Não encontramos nenhuma decisão americana sobre fair use, a regra de lá que permite algum uso sem autorização. Isso não prova que não exista. Isto não é aconselhamento jurídico.

## Que modelos um aplicativo pode levar

O DJoyride precisa poder se sustentar um dia, e queremos dizer com o que ele aprendeu. Cada grande gerador falha em uma das duas coisas. O modelo treinado MusicGen, com até 3,3 bilhões de números aprendidos, não pode ser usado em nada que ganhe dinheiro.[^11] O ACE-Step canta sob uma licença que permite qualquer uso, mas a página dele não diz com o que foi treinado.[^12] Os geradores comerciais são fechados.

No DDSP, ao contrário, uma rede pequena conduz uma produção de som comum, de modo que um trecho cantado vira um violino enquanto a altura e o volume ficam sob controle. O código dele pode ser usado para qualquer coisa.[^13] Modelos assim rodaram num navegador em 2021.[^14] Não conferimos a licença dos instrumentos já treinados.

## O que o DJoyride faz com isso

O DJoyride faz a sua música com regras e não tem nenhum modelo gerador, como dois outros artigos daqui descrevem.

A pesquisa apoia três coisas: cada parte pode ser aberta e mudada, sai uma peça inteira com um final, e o DJoyride pode dizer de onde tudo vem.

Ela também vai contra nós. Escrevemos que o DJoyride raramente surpreende, e no estudo dos oito botões o jeito que não podia surpreender foi o tocado por menos tempo. Nosso exemplo, Para Elisa como um tango, é o tipo de música que os ouvintes mais rebaixam quando acreditam que uma máquina a fez. E nada mede se as nossas catorze batidas fazem você se mexer.

O que decorre disso:

- A seguir: duas ou três versões de cada parte, escolhidas de ouvido.
- A seguir: “de novo, igual” ao lado de “outro”, para que a mesma peça possa voltar.
- A seguir: um botão giratório que vai de mais reto a mais no contratempo, posto no meio.
- Ainda não construído: toques espalhados de forma regular em volta de um anel, com o nome do ritmo.
- Ainda não construído: um rótulo em cada peça dizendo de que ela foi feita e o que você mudou.
- Ainda não construído: um pequeno modelo treinado que dá às notas das regras o som de um instrumento de verdade.

## O que não se sabe

O que acontece no primeiro minuto de um iniciante: não encontramos nenhum estudo sobre isso, nem um estudo controlado das ferramentas para iniciantes mais conhecidas. Procuramos só por pouco tempo, então podemos ter deixado passar algum. Ninguém mediu se as pessoas chamam de sua uma peça feita com uma ferramenta de regras. Os estudos sobre rótulos testaram palavras como “feito por uma máquina”, não um rótulo que diz a origem e a sua própria parte.

A primeira coisa o DJoyride poderia medir sozinho: o tempo entre abrir a página e o primeiro som, e até a primeira peça guardada.

[^1]: [Donahue, Simon e Dieleman](https://arxiv.org/abs/1810.05246), ACM Intelligent User Interfaces, 2019.

[^2]: [Louie, Coenen, Huang, Terry e Cai](https://doi.org/10.1145/3313831.3376739), CHI, 2020.

[^3]: [Norton, Mochon e Ariely](https://doi.org/10.1016/j.jcps.2011.08.002), Journal of Consumer Psychology, 2012.

[^4]: [Demaine et al.](https://arxiv.org/abs/0705.4085), arXiv, 2007.

[^5]: [Witek, Clarke, Wallentin, Kringelbach e Vuust](https://doi.org/10.1371/journal.pone.0094446), PLOS ONE, 2014.

[^6]: [Deezer e Ipsos](https://newsroom-deezer.com/2025/11/deezer-ipsos-survey-ai-music/), comunicado à imprensa, 2025.

[^7]: [Shank, Stefanik, Stuhlsatz, Kacirek e Belfi](https://doi.org/10.1037/xap0000447), Journal of Experimental Psychology: Applied, 2023.

[^8]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/warner-music-group-settles-with-suno/), imprensa especializada, 2025.

[^9]: [Music Business Worldwide](https://www.musicbusinessworldwide.com/sony-music-denied-bid-to-add-30k-recordings-to-its-udio-lawsuit/), imprensa especializada, 2026.

[^10]: [Regional Court Munich I](https://www.justiz.bayern.de/gerichte-und-behoerden/landgericht/muenchen-1/presse/2026/16.php), comunicado à imprensa 16/2026, 2026.

[^11]: [Copet et al.](https://arxiv.org/abs/2306.05284), NeurIPS, 2023.

[^12]: [ACE-Step](https://github.com/ace-step/ACE-Step), página do projeto, 2026.

[^13]: [Engel, Hantrakul, Gu e Roberts](https://arxiv.org/abs/2001.04643), arXiv, 2020.

[^14]: Carney, Li, Toh, Yu e Engel, workshop HAI-GEN no IUI, 2021.
