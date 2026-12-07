# Conteúdo do tarô

As 78 cartas do tarô Rider-Waite-Smith, com a descrição da imagem, o significado e o significado invertido. É a fonte de `frontend/src/data/tarot.json`, que alimenta a aba Tarô (`/tarot`) e a página de cada carta (`/tarot/:codigo`).

## Como este arquivo está organizado

- Primeiro os 22 Arcanos Maiores (0 a 21). Depois os 56 Arcanos Menores, naipe por naipe (Paus, Copas, Espadas, Ouros), do Ás ao Rei.
- Cada carta começa com `## Nome da carta` e tem sempre as mesmas partes, nesta ordem: **Código**, **Palavras-chave** (3 a 6, separadas por vírgula), **Na imagem**, **Significado** e **Invertida**.
- O código diz qual é a carta e qual é a imagem dela (`frontend/public/img/tarot/<código>.webp`): `ar00` a `ar21` para os Maiores; `wa` (Paus), `cu` (Copas), `sw` (Espadas) e `pe` (Ouros) seguidos de `01` a `14` para os Menores. 01 é o Ás, 11 o Valete, 12 o Cavaleiro, 13 a Rainha e 14 o Rei.
- Para editar, mude o texto direto aqui e rode `npm run tarot:gerar` na raiz. O script confere o formato, confere se a imagem de cada carta existe e reescreve o JSON. Depois, reconstrua o front (`docker compose up -d --build web` ou `npm start`).

## De onde vem este conteúdo

As imagens são as do baralho publicado em 1909 pela Rider & Son, desenhadas por Pamela Colman Smith (1878–1951) sob orientação de Arthur Edward Waite (1857–1942). Os arquivos vêm das digitalizações do Wikimedia Commons marcadas como domínio público, reduzidas para 400px de largura e convertidas para WebP (cerca de 70 KB cada). As versões recoloridas vendidas hoje têm direitos próprios e não são usadas aqui.

Os textos são uma tradução adaptada de *The Pictorial Key to the Tarot* (1910), de Waite, também em domínio público. A descrição de cada imagem foi resumida: Waite escreve páginas sobre os Arcanos Maiores, aqui ficam só os símbolos que se veem na carta. Nos significados, foram tirados os trechos que dependem do gênero de quem consulta ("se for homem") e as indicações de cor de pele e de cabelo que a cartomancia da época dava às cartas da corte. As palavras-chave são um resumo de cada significado.

Os significados de Waite são antigos e às vezes se contradizem: ele junta leituras de várias fontes e avisa quando elas não combinam. Por isso alguns textos trazem "outra leitura". Trate tudo como ponto de partida: o que a carta diz para você, nas suas tiragens, vale mais do que qualquer livro.

---

## O Louco

**Código:** ar00

**Palavras-chave:** começo, salto, liberdade, inocência, impulso

### Na imagem

Um jovem em roupas vistosas para à beira de um precipício, no alto das montanhas. Olha para o céu, não para o abismo, com uma rosa branca numa mão e, na outra, um bastão com uma trouxa bordada pendurada no ombro. Um cachorrinho pula ao lado dele e o sol brilha atrás. Para Waite, é o espírito em busca de experiência, como se anjos esperassem para ampará-lo caso saltasse.

### Significado

Loucura, mania, extravagância, embriaguez, delírio, frenesi. Na leitura de hoje, é também o salto no desconhecido: o começo de um caminho feito com confiança, ainda sem saber aonde ele leva.

### Invertida

Negligência, ausência, distração, descuido, apatia, vazio, vaidade.

---

## O Mago

**Código:** ar01

**Palavras-chave:** habilidade, vontade, diplomacia, autoconfiança

### Na imagem

Um jovem com manto de mago ergue um bastão para o céu com a mão direita e aponta para a terra com a esquerda: o que vem do alto desce para o mundo. Sobre a cabeça dele flutua o oito deitado, o sinal da vida infinita, e na cintura uma serpente morde a própria cauda. Na mesa à frente estão os símbolos dos quatro naipes (bastão, taça, espada e pentáculo), prontos para que ele os use como quiser. Embaixo crescem rosas e lírios.

### Significado

Habilidade, diplomacia, sutileza, jeito para lidar com as coisas; autoconfiança e vontade. Waite também lista doença, dor, perda e as armadilhas de inimigos.

### Invertida

Médico, mago, perturbação da mente, desonra, inquietação.

---

## A Sacerdotisa

**Código:** ar02

**Palavras-chave:** mistério, segredo, silêncio, sabedoria, intuição

### Na imagem

Ela está sentada entre duas colunas, uma branca e uma preta, com um véu bordado de palmas e romãs atrás de si. Tem a lua crescente aos pés, uma coroa com chifres e um globo na cabeça e uma cruz no peito. No colo segura um pergaminho com a palavra Tora, meio coberto pelo manto, para mostrar que algumas coisas são ditas e outras só sugeridas.

### Significado

Segredos, mistério, o futuro que ainda não se revelou; silêncio, tenacidade; sabedoria e conhecimento.

### Invertida

Paixão, ardor do corpo ou da moral, presunção, conhecimento superficial.

---

## A Imperatriz

**Código:** ar03

**Palavras-chave:** fertilidade, abundância, ação, iniciativa

### Na imagem

Uma figura majestosa, sentada entre almofadas, com roupas ricas e uma coroa de doze estrelas. Perto dela há um escudo com o símbolo de Vênus. À frente, um campo de trigo amadurece; ao fundo, uma cachoeira desce entre as árvores. O cetro dela termina num globo, o deste mundo. Waite a chama de mãe fecunda, o paraíso terreno.

### Significado

Fertilidade, ação, iniciativa, vida longa; o desconhecido, o que está oculto. Também dificuldade, dúvida e ignorância.

### Invertida

Luz, verdade, o desenrolar de assuntos complicados, alegrias públicas. Segundo outra leitura, hesitação.

---

## O Imperador

**Código:** ar04

**Palavras-chave:** estabilidade, poder, proteção, autoridade, razão

### Na imagem

Um rei coroado, imponente, sentado num trono de pedra com cabeças de carneiro nos braços. Segura um cetro em forma de cruz ansata e um globo na mão esquerda. É o poder deste mundo, a realização, a ordem que a Imperatriz faz florescer.

### Significado

Estabilidade, poder, proteção, realização; uma pessoa importante; ajuda, razão, convicção. Também autoridade e vontade.

### Invertida

Benevolência, compaixão, crédito. Também confusão para os inimigos, obstáculo, imaturidade.

---

## O Hierofante

**Código:** ar05

**Palavras-chave:** tradição, aliança, compromisso, ensinamento

### Na imagem

Ele usa a coroa tripla e está sentado entre duas colunas. Na mão esquerda segura um cetro com a cruz tripla; com a direita faz o sinal de bênção. A seus pés estão duas chaves cruzadas e dois sacerdotes ajoelhados. Waite o descreve como o poder da religião externa, assim como a Sacerdotisa é o do saber oculto.

### Significado

Casamento, aliança, cativeiro, servidão. Por outra leitura, misericórdia e bondade; inspiração; a pessoa a quem você recorre em busca de conselho.

### Invertida

Sociedade, bom entendimento, concórdia, bondade em excesso, fraqueza.

---

## Os Enamorados

**Código:** ar06

**Palavras-chave:** amor, atração, beleza, escolha, provas superadas

### Na imagem

O sol brilha no alto e, embaixo dele, um grande anjo de asas abertas derrama suas influências sobre um homem e uma mulher, nus um diante do outro, como Adão e Eva no paraíso. Atrás do homem está a Árvore da Vida, com doze frutos; atrás da mulher, a Árvore do Conhecimento, com a serpente enrolada. Para Waite, é a carta do amor humano, ainda inocente.

### Significado

Atração, amor, beleza, provas superadas.

### Invertida

Fracasso, planos insensatos. Outra leitura fala de casamento frustrado e de contrariedades de todo tipo.

---

## O Carro

**Código:** ar07

**Palavras-chave:** vitória, conquista, avanço, força de vontade

### Na imagem

Uma figura de porte real, com armadura e uma espada erguida, conduz um carro coberto por um dossel de estrelas. Duas esfinges, uma branca e uma preta, puxam o carro. Atrás dele fica uma cidade murada. É o herói vitorioso: a conquista em todos os planos, sobretudo a da mente.

### Significado

Socorro, providência; também guerra, triunfo, presunção, vingança, problemas.

### Invertida

Tumulto, briga, disputa, processo na justiça, derrota.

---

## A Força

**Código:** ar08

**Palavras-chave:** coragem, energia, força, generosidade, domínio de si

### Na imagem

Uma mulher vestida de branco, com uma coroa de flores, fecha com calma a boca de um leão. Sobre a cabeça dela paira o oito deitado, o mesmo sinal da vida que aparece no Mago. O leão já está domado e é conduzido por uma corrente de flores. Waite trocou esta carta de lugar com a Justiça: no baralho dele, a Força é a 8 e a Justiça a 11.

### Significado

Poder, energia, ação, coragem, grandeza de alma. Também sucesso completo e honras.

### Invertida

Despotismo, abuso de poder, fraqueza, discórdia, às vezes até desonra.

---

## O Eremita

**Código:** ar09

**Palavras-chave:** prudência, recolhimento, busca interior, cautela

### Na imagem

Um velho de manto e capuz está no alto de um monte, sozinho. Apoia-se num cajado e ergue uma lanterna, dentro da qual brilha uma estrela de seis pontas. Para Waite, não é alguém escondido do mundo, mas quem já chegou e ilumina o caminho: "onde eu estou, você também pode estar".

### Significado

Prudência, cautela. Também, e sobretudo, traição, fingimento, trapaça, corrupção.

### Invertida

Ocultação, disfarce, política, medo, cautela sem razão.

---

## A Roda da Fortuna

**Código:** ar10

**Palavras-chave:** destino, sorte, ciclos, mudança, sucesso

### Na imagem

Uma grande roda gira no céu, com letras inscritas que formam as palavras Taro e Rota. Uma esfinge com espada está sentada no alto; a serpente Tífon desce por um lado e uma figura com cabeça de chacal sobe pelo outro. Nos quatro cantos, entre nuvens, estão os quatro seres viventes da visão de Ezequiel (o anjo, a águia, o leão e o touro), lendo livros. É o movimento perpétuo do universo e o fluxo da vida humana.

### Significado

Destino, fortuna, sucesso, ascensão, sorte, felicidade.

### Invertida

Aumento, abundância, excesso.

---

## A Justiça

**Código:** ar11

**Palavras-chave:** equilíbrio, retidão, justiça, decisão

### Na imagem

Uma figura coroada está sentada entre duas colunas, como a Sacerdotisa. Segura uma espada erguida na mão direita e uma balança na esquerda. É o princípio moral que dá a cada um conforme as suas obras.

### Significado

Equidade, retidão, honestidade, capacidade de executar; a vitória de quem tem razão na justiça.

### Invertida

A lei em todos os seus ramos, complicações legais, intolerância, parcialidade, severidade excessiva.

---

## O Enforcado

**Código:** ar12

**Palavras-chave:** sacrifício, suspensão, sabedoria, intuição, novo olhar

### Na imagem

Um homem está pendurado de cabeça para baixo por um pé, numa forca em forma de T feita de madeira viva, com folhas. A outra perna se dobra atrás do joelho, formando uma cruz. Há um halo em volta da cabeça dele, e o rosto mostra um transe profundo, não sofrimento. Para Waite, a figura sugere a vida em suspenso, mas vida, e não morte.

### Significado

Sabedoria, cautela, discernimento, provações, sacrifício, intuição, divinação, profecia.

### Invertida

Egoísmo, a multidão, o corpo político.

---

## A Morte

**Código:** ar13

**Palavras-chave:** fim, transformação, encerramento, passagem

### Na imagem

Um cavaleiro de armadura, com o rosto de caveira, avança devagar num cavalo branco. Leva uma bandeira preta com uma rosa branca, que significa vida. Diante dele caem um rei, uma donzela e uma criança, enquanto um bispo espera de mãos juntas. No horizonte, entre duas torres, nasce o sol da imortalidade. Waite a lê como mudança, transformação e passagem de um estado a outro.

### Significado

Fim, mortalidade, destruição, decomposição. Para quem planeja casar, fracasso desses planos; em geral, muitas contrariedades.

### Invertida

Inércia, sono, letargia, paralisia, sonambulismo; esperança destruída.

---

## A Temperança

**Código:** ar14

**Palavras-chave:** moderação, equilíbrio, paciência, cuidado

### Na imagem

Um anjo de asas abertas, com o sinal do sol na testa, derrama a água da vida de uma taça para outra. Tem um pé na terra e outro na água. Ao lado crescem íris, e um caminho sobe até montanhas no horizonte, onde uma grande luz deixa ver uma coroa.

### Significado

Economia, moderação, comedimento, boa administração, adaptação.

### Invertida

Assuntos ligados a igrejas, religiões, seitas e ao sacerdócio. Também desunião, combinações infelizes, interesses em conflito.

---

## O Diabo

**Código:** ar15

**Palavras-chave:** força bruta, apego, fatalidade, prisão, intensidade

### Na imagem

Um bode chifrudo, com asas de morcego, está de pé sobre um altar. Tem um pentagrama invertido na testa, ergue a mão direita e segura uma tocha virada para baixo na esquerda. Presos ao altar por correntes no pescoço estão um homem e uma mulher, com chifres e caudas. As correntes são frouxas: para Waite, é a prisão da vida material, e quem está acima deles não será seu senhor para sempre.

### Significado

Devastação, violência, veemência, esforços extraordinários, força, fatalidade; aquilo que está predestinado, mas que nem por isso é mau.

### Invertida

Fatalidade ruim, fraqueza, mesquinhez, cegueira.

---

## A Torre

**Código:** ar16

**Palavras-chave:** ruptura, queda, imprevisto, revelação

### Na imagem

Um raio atinge o alto de uma torre e derruba a coroa que a fecha. Saem chamas pelas janelas e duas pessoas caem de cabeça. Gotas de fogo, em forma de letra iod, caem do céu. Waite a lê como a ruína de uma casa construída sobre a falsidade.

### Significado

Miséria, aflição, pobreza, adversidade, calamidade, desonra, engano, ruína. É sobretudo a carta da catástrofe imprevista.

### Invertida

Segundo uma leitura, o mesmo em grau menor. Também opressão, prisão, tirania.

---

## A Estrela

**Código:** ar17

**Palavras-chave:** esperança, renovação, inspiração, generosidade

### Na imagem

Uma grande estrela de oito pontas brilha, rodeada de sete estrelas menores. Embaixo, uma mulher nua ajoelha-se com um joelho na terra e o pé na água, despejando a água da vida de dois jarros, um no lago e outro no chão. Atrás dela, num arbusto, pousa um pássaro. Waite fala de juventude e beleza eternas, e dos dons do espírito dados de graça.

### Significado

Perda, roubo, privação, abandono. Outra leitura, hoje a mais conhecida, diz esperança e boas perspectivas.

### Invertida

Arrogância, altivez, impotência.

---

## A Lua

**Código:** ar18

**Palavras-chave:** ilusão, medo, imaginação, o oculto, incerteza

### Na imagem

A lua, com um rosto de perfil, brilha entre duas torres e deixa cair gotas de orvalho. Um cachorro e um lobo uivam para ela, e de uma poça d'água um lagostim sai rastejando para a terra. Um caminho passa entre as torres e some ao longe. Para Waite, é a vida da imaginação separada da vida do espírito: só há luz refletida para guiar, e os animais são os medos da mente diante do desconhecido.

### Significado

Inimigos ocultos, perigo, calúnia, escuridão, terror, engano, forças ocultas, erro.

### Invertida

Instabilidade, inconstância, silêncio; enganos e erros menores.

---

## O Sol

**Código:** ar19

**Palavras-chave:** alegria, sucesso, vitalidade, contentamento

### Na imagem

Um sol grande, de rosto humano, brilha sobre um muro com girassóis. À frente, uma criança nua monta um cavalo branco e carrega um estandarte vermelho. Waite a lê como a passagem da luz deste mundo para a luz do espírito, com a criança como símbolo de simplicidade e de sabedoria.

### Significado

Felicidade material, casamento feliz, contentamento.

### Invertida

O mesmo, em grau menor.

---

## O Julgamento

**Código:** ar20

**Palavras-chave:** renovação, chamado, despertar, mudança de posição

### Na imagem

Um grande anjo entre nuvens toca uma trombeta com uma bandeira que tem uma cruz. Embaixo, os mortos se levantam dos túmulos (uma mulher, um homem e uma criança, e outros ao fundo) com os braços abertos, em espanto e adoração. Para Waite, é a transformação que acontece em resposta a um chamado, ouvido e respondido por dentro.

### Significado

Mudança de posição, renovação, desfecho. Outra leitura fala de perda total num processo.

### Invertida

Fraqueza, covardia, ingenuidade. Também deliberação, decisão, sentença.

---

## O Mundo

**Código:** ar21

**Palavras-chave:** realização, conclusão, viagem, recompensa

### Na imagem

Uma figura dança envolta num lenço, dentro de uma grande guirlanda oval, com um bastão em cada mão. Nos quatro cantos estão os mesmos seres viventes da Roda da Fortuna: o anjo, a águia, o touro e o leão. É a última mensagem dos Arcanos Maiores, a perfeição e o fim do ciclo.

### Significado

Sucesso garantido, recompensa, viagem, caminho, mudança de terra, partida, mudança de lugar.

### Invertida

Inércia, fixidez, estagnação, permanência.

---

## Ás de Paus

**Código:** wa01

**Palavras-chave:** criação, começo, energia, iniciativa, origem

### Na imagem

Uma mão sai de uma nuvem e segura um bastão robusto, com folhas brotando. Ao fundo, um castelo no alto de um monte, um rio e árvores.

### Significado

Criação, invenção, empreendimento e as forças que levam a eles; princípio, começo, fonte; nascimento, família, origem. É o ponto de partida dos empreendimentos. Segundo outra leitura, dinheiro, fortuna, herança.

### Invertida

Queda, decadência, ruína, perdição. Também uma alegria encoberta.

---

## Dois de Paus

**Código:** wa02

**Palavras-chave:** domínio, planos, riqueza, insatisfação

### Na imagem

Um homem alto olha do alto de uma muralha para o mar e a costa. Segura um globo na mão direita e, com a esquerda, um bastão apoiado na muralha; outro bastão está preso numa argola. Do lado esquerdo há uma rosa, uma cruz e um lírio.

### Significado

As duas leituras não se conciliam: de um lado, riqueza, fortuna, magnificência; do outro, sofrimento físico, doença, desgosto, tristeza, mortificação. A imagem sugere um senhor que contempla os seus domínios e o globo, com a tristeza de Alexandre diante de toda a grandeza deste mundo.

### Invertida

Surpresa, espanto, encantamento, emoção, perturbação, medo.

---

## Três de Paus

**Código:** wa03

**Palavras-chave:** expansão, empreendimento, comércio, cooperação

### Na imagem

Uma figura calma e imponente, de costas, olha da beira de um penhasco para os navios que passam no mar. Três bastões estão fincados no chão, e ela se apoia de leve num deles.

### Significado

Força estabelecida, empreendimento, esforço, comércio, descoberta: os navios são dele e levam as suas mercadorias. A carta também fala de uma boa cooperação nos negócios, como se o comerciante bem-sucedido olhasse para o seu lado disposto a ajudar.

### Invertida

O fim dos problemas, a pausa ou o fim da adversidade, do trabalho pesado e da decepção.

---

## Quatro de Paus

**Código:** wa04

**Palavras-chave:** celebração, lar, harmonia, paz, prosperidade

### Na imagem

Uma grande guirlanda está pendurada entre quatro bastões fincados à frente. Duas mulheres erguem buquês de flores. Ao lado, uma ponte sobre um fosso leva a uma velha casa senhorial.

### Significado

Aqui os significados estão quase na superfície: vida no campo, refúgio, uma espécie de festa da colheita em casa, descanso, concórdia, harmonia, prosperidade, paz e a obra perfeita de tudo isso.

### Invertida

O significado não muda: prosperidade, crescimento, felicidade, beleza, enfeite.

---

## Cinco de Paus

**Código:** wa05

**Palavras-chave:** competição, disputa, luta, conflito

### Na imagem

Um grupo de jovens brande bastões, como se brincasse ou brigasse. É uma guerra de mentira.

### Significado

Imitação, como numa luta de brincadeira, mas também a competição e a luta árduas na busca por riqueza e fortuna. Neste sentido, liga-se à batalha da vida. Por isso algumas leituras dizem que é uma carta de ouro, ganho e opulência.

### Invertida

Processos, disputas, trapaça, contradição.

---

## Seis de Paus

**Código:** wa06

**Palavras-chave:** vitória, reconhecimento, boas notícias, triunfo

### Na imagem

Um cavaleiro coroado de louros leva um bastão enfeitado com uma coroa de louros. Ao lado dele vão homens a pé, também com bastões.

### Significado

A carta foi desenhada para cobrir vários sentidos. Na superfície, é um vencedor em triunfo, mas também uma grande notícia, como a que o mensageiro do rei traria com pompa. É a expectativa coroada pelo próprio desejo, a coroa da esperança.

### Invertida

Apreensão, medo, como o de um inimigo vitorioso à porta; traição, deslealdade, como portões abertos ao inimigo. Também um atraso sem prazo.

---

## Sete de Paus

**Código:** wa07

**Palavras-chave:** coragem, defesa, resistência, vantagem

### Na imagem

Um jovem no alto de um rochedo brande um bastão. Seis outros bastões se erguem contra ele, vindos de baixo.

### Significado

É uma carta de valentia: seis atacam um, mas ele está na posição de vantagem. No plano das ideias, discussão, briga de palavras; nos negócios, negociação, guerra comercial, troca, concorrência. É também uma carta de sucesso, porque quem luta está no alto e os inimigos talvez não consigam alcançá-lo.

### Invertida

Perplexidade, embaraço, ansiedade. Também um aviso contra a indecisão.

---

## Oito de Paus

**Código:** wa08

**Palavras-chave:** rapidez, movimento, notícias, pressa

### Na imagem

Oito bastões voam juntos sobre uma paisagem aberta, já chegando ao fim do percurso. O que eles anunciam está perto, talvez já na porta.

### Significado

Atividade nos empreendimentos e o caminho dessa atividade; rapidez, como a de um mensageiro expresso; muita pressa, muita esperança, velocidade rumo a um fim que promete felicidade. Em geral, tudo o que está em movimento. Também as flechas do amor.

### Invertida

Flechas do ciúme, discussão interna, peso na consciência, brigas; para quem é casado, brigas em casa.

---

## Nove de Paus

**Código:** wa09

**Palavras-chave:** resistência, defesa, vigilância, persistência

### Na imagem

Uma figura com a cabeça enfaixada apoia-se no seu bastão e olha com expectativa, como quem espera um inimigo. Atrás dela, oito outros bastões estão em pé, em fila, como uma paliçada.

### Significado

Força diante da oposição. Se atacada, a pessoa vai enfrentar o ataque com ousadia, e o seu porte mostra que pode ser uma adversária temível. Junto com isso vêm atraso, suspensão, adiamento.

### Invertida

Obstáculos, adversidade, calamidade.

---

## Dez de Paus

**Código:** wa10

**Palavras-chave:** fardo, opressão, sobrecarga, responsabilidade

### Na imagem

Um homem caminha curvado pelo peso dos dez bastões que carrega abraçados, a caminho de uma cidade.

### Significado

Uma carta de muitos sentidos, e nem todos se conciliam. O principal é a opressão, simplesmente; mas também fortuna, ganho, qualquer tipo de sucesso, e então a opressão dessas coisas. É ainda uma carta de falsas aparências, disfarce, perfídia. Se o Nove de Espadas vier em seguida, o sucesso se frustra; numa questão de justiça, haverá perda.

### Invertida

Contrariedades, dificuldades, intrigas e o que se parece com elas.

---

## Valete de Paus

**Código:** wa11

**Palavras-chave:** mensagem, novidade, entusiasmo, fidelidade

### Na imagem

Numa paisagem parecida com a do Cavaleiro, um jovem está de pé, como quem faz uma proclamação. É desconhecido, mas fiel, e as notícias que traz são estranhas.

### Significado

Um jovem fiel, um enamorado, um enviado, um carteiro. Ao lado de outra pessoa, dará um bom testemunho sobre ela. Se vier seguido do Valete de Copas, um rival perigoso. Tem as qualidades principais do seu naipe. Pode significar notícias da família.

### Invertida

Histórias, anúncios, más notícias. Também indecisão e a instabilidade que vem com ela.

---

## Cavaleiro de Paus

**Código:** wa12

**Palavras-chave:** partida, viagem, mudança, ímpeto

### Na imagem

Ele aparece como se estivesse em viagem, armado com um bastão curto, e, embora de armadura, não vai para a guerra. Passa por montes ou pirâmides. O movimento do cavalo, empinado, mostra o caráter do cavaleiro: o humor precipitado.

### Significado

Partida, ausência, fuga, emigração. Um jovem amigável. Mudança de casa.

### Invertida

Rompimento, divisão, interrupção, discórdia.

---

## Rainha de Paus

**Código:** wa13

**Palavras-chave:** calor, generosidade, honra, sucesso nos negócios

### Na imagem

Ela está sentada num trono enfeitado com leões e segura um bastão florido e um girassol. Aos pés dela há um gato preto. Os bastões deste naipe têm sempre folhas, porque é o naipe da vida e da animação. A personalidade da Rainha corresponde à do Rei, mas é mais magnética.

### Significado

Uma mulher do campo, amigável, casta, amorosa, honrada. Se a carta ao lado dela representa um homem, ela gosta dele; se representa uma mulher, ela se interessa por quem consulta. Também amor ao dinheiro, ou um certo sucesso nos negócios.

### Invertida

Boa, econômica, prestativa, útil. Em certas posições e perto de cartas que puxem nessa direção, também oposição, ciúme e até engano e infidelidade.

---

## Rei de Paus

**Código:** wa14

**Palavras-chave:** honestidade, liderança, ardor, nobreza

### Na imagem

O Rei ergue um bastão florido e usa, como os outros três reis, um gorro sob a coroa. No encosto do trono há leões e salamandras. A natureza que a carta representa é ardente, ágil, animada, apaixonada, nobre.

### Significado

Um homem do campo, amigável, em geral casado, honesto e consciencioso. A carta sempre significa honestidade e pode trazer a notícia de uma herança inesperada, para logo.

### Invertida

Bom, mas severo; austero, mas tolerante.

---

## Ás de Copas

**Código:** cu01

**Palavras-chave:** amor, alegria, abundância, coração aberto

### Na imagem

Uma mão sai de uma nuvem e segura na palma uma taça, da qual correm quatro fios d'água. Uma pomba desce com uma hóstia marcada por uma cruz no bico, para pô-la na taça. Embaixo há águas com nenúfares, e gotas de orvalho caem por todos os lados.

### Significado

Casa do coração verdadeiro, alegria, contentamento, morada, alimento, abundância, fertilidade; a mesa sagrada e a felicidade que vem dela.

### Invertida

Casa do coração falso, mudança, instabilidade, revolução.

---

## Dois de Copas

**Código:** cu02

**Palavras-chave:** união, amor, amizade, afinidade, parceria

### Na imagem

Um rapaz e uma moça brindam um ao outro. Sobre as taças sobe o caduceu de Hermes, e entre as grandes asas dele aparece uma cabeça de leão.

### Significado

Amor, paixão, amizade, afinidade, união, concórdia, simpatia, a relação entre duas pessoas. E, além de qualquer adivinhação, aquele desejo que não está na Natureza, mas pelo qual a Natureza se santifica.

### Invertida

Luxúria, cobiça, ciúme, vontade, desejo.

---

## Três de Copas

**Código:** cu03

**Palavras-chave:** celebração, amizade, alegria, cura, plenitude

### Na imagem

Três moças num jardim erguem as taças, como se brindassem umas às outras.

### Significado

A conclusão de qualquer assunto com fartura, perfeição e alegria; desfecho feliz, vitória, realização, consolo, cura.

### Invertida

Rapidez, despacho, realização, fim. Também o lado do excesso nos prazeres do corpo e dos sentidos.

---

## Quatro de Copas

**Código:** cu04

**Palavras-chave:** tédio, insatisfação, apatia, oferta ignorada

### Na imagem

Um jovem está sentado sob uma árvore e olha para três taças na grama à sua frente. Um braço sai de uma nuvem e lhe oferece outra taça. Mesmo assim, a expressão dele é de descontentamento com tudo em volta.

### Significado

Cansaço, desgosto, aversão, aborrecimentos imaginários, como se o vinho deste mundo só tivesse trazido saciedade. Outro vinho, como um presente das fadas, é oferecido, mas ele não vê consolo nisso. É também uma carta de prazer misturado.

### Invertida

Novidade, presságio, novo ensinamento, novas relações.

---

## Cinco de Copas

**Código:** cu05

**Palavras-chave:** perda, luto, arrependimento, o que ainda resta

### Na imagem

Uma figura escura, de capa, olha de lado para três taças caídas; duas outras continuam em pé atrás dela. Ao fundo, uma ponte leva a uma pequena torre.

### Significado

É uma carta de perda, mas algo sobra: três foram levadas, duas ficaram. É uma carta de herança, patrimônio, transmissão, mas que não corresponde ao esperado. Para alguns, é uma carta de casamento, mas não sem amargura ou frustração.

### Invertida

Notícias, alianças, afinidade, parentesco, ancestralidade, retorno, planos falsos.

---

## Seis de Copas

**Código:** cu06

**Palavras-chave:** memória, infância, nostalgia, passado

### Na imagem

Crianças num jardim antigo, com as taças cheias de flores. Um menino oferece uma taça a uma menina.

### Significado

Uma carta do passado e das lembranças, de olhar para trás, por exemplo para a infância; felicidade, prazer, mas vindos do passado; coisas que já se foram. Outra leitura inverte isso: novas relações, novo conhecimento, novo ambiente, e então as crianças brincam num lugar desconhecido.

### Invertida

O futuro, a renovação, o que vai acontecer em breve.

---

## Sete de Copas

**Código:** cu07

**Palavras-chave:** fantasia, ilusão, imaginação, escolhas

### Na imagem

Uma figura de costas olha para sete taças estranhas que flutuam nas nuvens, cheias de visões: uma cabeça, uma figura velada, uma serpente, um castelo, joias, uma coroa de louros, um dragão. São imagens do espírito fantasioso.

### Significado

Favores das fadas, imagens de reflexão, sentimento, imaginação, coisas vistas no espelho da contemplação. Algum avanço nesses campos, mas nada permanente ou concreto.

### Invertida

Desejo, vontade, determinação, projeto.

---

## Oito de Copas

**Código:** cu08

**Palavras-chave:** partida, desapego, busca, declínio

### Na imagem

Sob a lua, um homem de aparência abatida vai embora, de costas, deixando oito taças empilhadas: a felicidade, o empreendimento ou a preocupação de antes.

### Significado

A carta fala por si na superfície, mas outras leituras são o oposto: alegria, brandura, timidez, honra, modéstia. Na prática, ela costuma mostrar o declínio de um assunto, ou que algo que parecia importante tem pouca importância, para o bem ou para o mal.

### Invertida

Grande alegria, felicidade, festa.

---

## Nove de Copas

**Código:** cu09

**Palavras-chave:** satisfação, desejo realizado, contentamento, bem-estar

### Na imagem

Um homem robusto, sentado e de braços cruzados, festejou até se fartar. Atrás dele, num balcão em arco, há vinho em abundância, sinal de que o futuro também está garantido. A imagem mostra só o lado material, mas há outros.

### Significado

Concórdia, contentamento, bem-estar do corpo. Também vitória, sucesso, vantagem; satisfação para quem consulta ou para quem a consulta é feita.

### Invertida

Verdade, lealdade, liberdade. As leituras variam e incluem erros e imperfeições.

---

## Dez de Copas

**Código:** cu10

**Palavras-chave:** felicidade em família, paz, harmonia, amor pleno

### Na imagem

As taças aparecem num arco-íris, e um casal embaixo as contempla com espanto e êxtase: ele a abraça com um braço e ergue o outro; ela também ergue o braço. Duas crianças dançam perto deles sem notar o prodígio, felizes do seu jeito. Ao fundo há uma casa.

### Significado

Contentamento, descanso do coração inteiro; a perfeição desse estado; também a perfeição do amor humano e da amizade. Ao lado de várias cartas com figuras, uma pessoa que cuida dos interesses de quem consulta. Também a cidade, a vila ou o lugar onde quem consulta mora.

### Invertida

Descanso do coração falso, indignação, violência.

---

## Valete de Copas

**Código:** cu11

**Palavras-chave:** mensagem, sensibilidade, estudo, imaginação

### Na imagem

Um pajem gracioso, de ar estudioso e atento, contempla um peixe que sai de uma taça para olhar para ele. São as imagens da mente tomando forma.

### Significado

Um jovem disposto a servir, com quem quem consulta vai se ligar; um jovem estudioso; notícias, mensagem; aplicação, reflexão, meditação. Também essas coisas voltadas para os negócios.

### Invertida

Gosto, inclinação, apego, sedução, engano, artifício.

---

## Cavaleiro de Copas

**Código:** cu12

**Palavras-chave:** chegada, convite, proposta, romantismo

### Na imagem

Gracioso, mas não guerreiro, ele cavalga tranquilo, com um elmo de asas, que remete aos dons mais altos da imaginação. Leva uma taça estendida à frente. Também é um sonhador, mas as imagens dos sentidos o assombram nas visões.

### Significado

Chegada, aproximação, às vezes a de um mensageiro; avanços, proposta, conduta, convite, estímulo.

### Invertida

Trapaça, artifício, astúcia, fraude, falsidade.

---

## Rainha de Copas

**Código:** cu13

**Palavras-chave:** intuição, cuidado, visão, amor, sabedoria

### Na imagem

Bela e sonhadora, ela está sentada à beira do mar e olha para uma taça fechada e enfeitada, como quem vê visões nela. Mas este é só um dos seus lados: ela vê e também age, e a sua ação alimenta o seu sonho.

### Significado

Uma mulher boa, honesta e dedicada, que vai prestar algum serviço a quem consulta; inteligência amorosa e, por isso, o dom da visão; sucesso, felicidade, prazer. Também sabedoria e virtude.

### Invertida

As leituras variam: uma mulher boa; ou uma mulher distinta, mas em quem não se pode confiar; perversidade, vício, desonra.

---

## Rei de Copas

**Código:** cu14

**Palavras-chave:** equilíbrio emocional, responsabilidade, arte, generosidade

### Na imagem

Ele segura um cetro curto na mão esquerda e uma grande taça na direita. O trono está sobre o mar: de um lado passa um navio, do outro salta um golfinho. A água, própria do naipe de Copas, aparece em todas as cartas da corte.

### Significado

Um homem de negócios, da lei ou da religião; responsável, disposto a ajudar quem consulta. Também equidade, arte e ciência, e quem trabalha com elas; inteligência criativa.

### Invertida

Um homem desonesto, de jogo duplo; trapaça, extorsão, injustiça, vício, escândalo, pilhagem, perda considerável.

---

## Ás de Espadas

**Código:** sw01

**Palavras-chave:** força, clareza, conquista, triunfo

### Na imagem

Uma mão sai de uma nuvem e segura uma espada erguida, com a ponta cercada por uma coroa da qual pendem ramos de oliveira e de palmeira. Embaixo, montanhas.

### Significado

Triunfo, o grau excessivo de tudo, conquista, triunfo da força. É uma carta de grande força, no amor e no ódio. A coroa pode ter um sentido muito mais alto do que o que costuma caber na adivinhação.

### Invertida

O mesmo, mas com resultados desastrosos. Outra leitura diz concepção, parto, aumento, multiplicidade.

---

## Dois de Espadas

**Código:** sw02

**Palavras-chave:** impasse, equilíbrio, trégua, decisão adiada

### Na imagem

Uma mulher de olhos vendados, sentada à beira da água, equilibra duas espadas cruzadas sobre os ombros. Uma lua crescente brilha no céu.

### Significado

Conformidade e o equilíbrio que ela sugere, coragem, amizade, concórdia em tempo de armas. Outra leitura dá ternura, afeto, intimidade. A harmonia e as outras leituras boas devem ser vistas com reserva, porque as Espadas em geral não simbolizam forças benfazejas.

### Invertida

Impostura, falsidade, jogo duplo, deslealdade.

---

## Três de Espadas

**Código:** sw03

**Palavras-chave:** dor, separação, tristeza, rompimento

### Na imagem

Três espadas atravessam um coração. Atrás, nuvens e chuva.

### Significado

Afastamento, ausência, atraso, divisão, rompimento, dispersão, e tudo o que a imagem quer dizer, simples e óbvio demais para precisar ser listado.

### Invertida

Alienação da mente, erro, perda, distração, desordem, confusão.

---

## Quatro de Espadas

**Código:** sw04

**Palavras-chave:** descanso, recolhimento, pausa, recuperação

### Na imagem

A efígie de um cavaleiro em posição de oração, deitada sobre o seu túmulo. Três espadas estão penduradas acima dele e uma está deitada ao longo do túmulo. Um vitral se vê ao fundo.

### Significado

Vigilância, retiro, solidão, o repouso do eremita, exílio, túmulo e caixão. Foram estes últimos que sugeriram a imagem.

### Invertida

Boa administração, cautela, economia, avareza, precaução, testamento.

---

## Cinco de Espadas

**Código:** sw05

**Palavras-chave:** derrota, perda, desonra, vitória vazia

### Na imagem

Um homem com ar de desdém olha para duas figuras abatidas que vão embora. As espadas delas estão no chão. Ele leva duas no ombro esquerdo e uma terceira na mão direita, com a ponta para baixo. É o senhor do campo de batalha.

### Significado

Degradação, destruição, revogação, infâmia, desonra, perda, e tudo o que se parece com isso.

### Invertida

O mesmo; enterro e funerais.

---

## Seis de Espadas

**Código:** sw06

**Palavras-chave:** travessia, viagem, transição, caminho

### Na imagem

Um barqueiro leva passageiros no seu barco até a outra margem: uma mulher encapuzada e uma criança, com seis espadas fincadas na proa. A água está calma e, como a carga é leve, o trabalho não está acima das forças dele.

### Significado

Viagem pela água, rota, caminho, enviado, encarregado, expediente.

### Invertida

Declaração, confissão, publicidade. Uma leitura diz que é uma proposta de amor.

---

## Sete de Espadas

**Código:** sw07

**Palavras-chave:** plano, astúcia, tentativa, esperteza

### Na imagem

Um homem leva cinco espadas às pressas, olhando para trás; as outras duas ficam fincadas no chão. Há um acampamento bem perto.

### Significado

Plano, tentativa, desejo, esperança, confiança. Também briga, um plano que pode falhar, aborrecimento. O sentido da imagem é incerto, porque as leituras discordam muito entre si.

### Invertida

Bom conselho, orientação, instrução, calúnia, falatório.

---

## Oito de Espadas

**Código:** sw08

**Palavras-chave:** restrição, bloqueio, crise, prisão temporária

### Na imagem

Uma mulher amarrada e de olhos vendados, cercada pelas oito espadas da carta, de pé num chão encharcado. Ao longe, um castelo no alto de um rochedo. Mesmo assim, é uma carta de prisão passageira, não de cativeiro sem volta.

### Significado

Más notícias, desgosto violento, crise, censura, poder amarrado, conflito, calúnia. Também doença.

### Invertida

Inquietação, dificuldade, oposição, acidente, traição; o imprevisto; fatalidade.

---

## Nove de Espadas

**Código:** sw09

**Palavras-chave:** angústia, aflição, insônia, desespero

### Na imagem

Uma pessoa sentada na cama, em lamento, com as nove espadas acima dela. Está como quem não conhece dor igual à sua. É uma carta de desolação completa.

### Significado

Morte, fracasso, aborto, atraso, engano, decepção, desespero.

### Invertida

Prisão, suspeita, dúvida, medo razoável, vergonha.

---

## Dez de Espadas

**Código:** sw10

**Palavras-chave:** fim doloroso, colapso, fundo do poço, amanhecer

### Na imagem

Uma figura caída de bruços, atravessada por todas as dez espadas da carta. O céu é escuro, mas no horizonte, sobre a água, clareia.

### Significado

Tudo o que a imagem sugere; também dor, aflição, lágrimas, tristeza, desolação. Não é especialmente uma carta de morte violenta.

### Invertida

Vantagem, lucro, sucesso, favor, mas nada disso é permanente. Também poder e autoridade.

---

## Valete de Espadas

**Código:** sw11

**Palavras-chave:** vigilância, alerta, observação, curiosidade

### Na imagem

Uma figura ágil e ativa segura uma espada erguida com as duas mãos enquanto caminha depressa. Passa por terreno acidentado, e as nuvens se amontoam em volta de forma selvagem. Está atenta, olhando para um lado e para outro, como se um inimigo pudesse aparecer a qualquer momento.

### Significado

Autoridade, supervisão, serviço secreto, vigilância, espionagem, exame, e as qualidades que vêm com isso.

### Invertida

O lado pior dessas qualidades; o imprevisto, estar despreparado. Também sugere doença.

---

## Cavaleiro de Espadas

**Código:** sw12

**Palavras-chave:** ação rápida, coragem, ataque, impetuosidade

### Na imagem

Ele cavalga a galope, de espada erguida, como se dispersasse os inimigos. Na imagem, é o herói da cavalaria romântica: poderia ser Galahad, cuja espada é rápida e certeira porque o coração dele é puro.

### Significado

Habilidade, bravura, capacidade, defesa, jeito; inimizade, ira, guerra, destruição, oposição, resistência, ruína. Num certo sentido a carta significa morte, mas só quando está perto de outras cartas de fatalidade.

### Invertida

Imprudência, incapacidade, extravagância.

---

## Rainha de Espadas

**Código:** sw13

**Palavras-chave:** perda, solidão, lucidez, separação

### Na imagem

A mão direita dela ergue a espada na vertical, com o punho apoiado no braço do trono; a esquerda está estendida, com o braço erguido. O rosto é severo, mas sereno, e sugere intimidade com a dor. Não representa misericórdia e, apesar da espada, mal chega a ser um símbolo de poder.

### Significado

Viuvez, tristeza e embaraço, ausência, esterilidade, luto, privação, separação.

### Invertida

Malícia, intolerância, artifício, puritanismo, desgraça, engano.

---

## Rei de Espadas

**Código:** sw14

**Palavras-chave:** julgamento, autoridade, intelecto, lei

### Na imagem

Ele está sentado para julgar, com a espada desembainhada. Lembra, é claro, o símbolo da Justiça nos Arcanos Maiores, e pode representar essa virtude, mas é mais o poder de vida e de morte que vem do seu cargo.

### Significado

Tudo o que nasce da ideia de julgamento e o que se liga a ela: poder, comando, autoridade, inteligência combativa, lei, cargos do Estado.

### Invertida

Crueldade, perversidade, barbárie, perfídia, má intenção.

---

## Ás de Ouros

**Código:** pe01

**Palavras-chave:** prosperidade, riqueza, contentamento, começo material

### Na imagem

Uma mão sai, como sempre, de uma nuvem e segura um pentáculo. Embaixo, um jardim florido com um arco de rosas que dá para as montanhas.

### Significado

Contentamento perfeito, felicidade, êxtase. Também inteligência rápida; ouro.

### Invertida

O lado ruim da riqueza, má inteligência; também grande riqueza. De todo modo, a carta mostra prosperidade e boas condições materiais, mas se elas fazem bem a quem as tem depende de a carta estar invertida ou não.

---

## Dois de Ouros

**Código:** pe02

**Palavras-chave:** equilíbrio, malabarismo, adaptação, alegria

### Na imagem

Um jovem dança com um pentáculo em cada mão, e os dois estão ligados pelo cordão sem fim em forma de oito. Atrás dele, navios sobem e descem nas ondas altas.

### Significado

De um lado, é uma carta de alegria, diversão e o que vem com elas, que é o tema da imagem. Mas também é lida como notícias e mensagens por escrito, obstáculos, agitação, problemas, confusão.

### Invertida

Alegria forçada, prazer fingido, sentido literal, caligrafia, redação, letras de câmbio.

---

## Três de Ouros

**Código:** pe03

**Palavras-chave:** trabalho, ofício, habilidade, reconhecimento

### Na imagem

Um escultor trabalha num mosteiro, de pé num banco, enquanto um monge e uma figura de capa olham os planos. Compare com o Oito de Ouros: o aprendiz de lá recebeu a sua recompensa e agora trabalha de verdade.

### Significado

Ofício, comércio, trabalho especializado. Em geral, porém, é vista como carta de nobreza, aristocracia, renome, glória.

### Invertida

Mediocridade, no trabalho e em outras coisas; infantilidade, mesquinhez, fraqueza.

---

## Quatro de Ouros

**Código:** pe04

**Palavras-chave:** segurança, posse, apego, controle

### Na imagem

Uma figura coroada, com um pentáculo sobre a coroa, aperta outro com as mãos e os braços; dois pentáculos estão sob os pés dela. Segura firme o que tem. Atrás, uma cidade.

### Significado

A segurança das posses, agarrar-se ao que se tem; presente, legado, herança.

### Invertida

Suspense, atraso, oposição.

---

## Cinco de Ouros

**Código:** pe05

**Palavras-chave:** dificuldade material, privação, exclusão, ajuda por perto

### Na imagem

Dois mendigos passam sob uma tempestade de neve diante de uma janela iluminada, um deles de muletas.

### Significado

A carta prevê, acima de tudo, problemas materiais, seja na forma da imagem, a miséria, seja de outra forma. Para alguns cartomantes, é uma carta de amor e de amantes: esposa, marido, amigo, amante; também concordância, afinidades. As duas leituras não se conciliam.

### Invertida

Desordem, caos, ruína, discórdia, libertinagem.

---

## Seis de Ouros

**Código:** pe06

**Palavras-chave:** generosidade, dar e receber, partilha, bondade

### Na imagem

Uma pessoa vestida de comerciante pesa moedas numa balança e as distribui aos necessitados. É uma prova do sucesso dela na vida e também da bondade do seu coração.

### Significado

Presentes, dádivas, satisfação. Outra leitura diz atenção, vigilância: agora é a hora certa, a prosperidade presente.

### Invertida

Desejo, cobiça, inveja, ciúme, ilusão.

---

## Sete de Ouros

**Código:** pe07

**Palavras-chave:** paciência, colheita, avaliação, investimento

### Na imagem

Um jovem, apoiado na enxada, olha com atenção para sete pentáculos presos a uma moita verde à sua direita. Dir-se-ia que são os seus tesouros e que o coração dele está ali.

### Significado

As leituras se contradizem muito. Em geral, é uma carta de dinheiro, negócios, trocas. Mas uma leitura dá discussão e brigas, e outra inocência, engenhosidade, purificação.

### Invertida

Motivo de preocupação com dinheiro que se pense em emprestar.

---

## Oito de Ouros

**Código:** pe08

**Palavras-chave:** dedicação, aprendizado, ofício, trabalho bem feito

### Na imagem

Um artesão trabalha a pedra num banco e expõe as peças prontas como troféus. Ao longe, uma cidade.

### Significado

Trabalho, emprego, encomenda, habilidade no ofício e nos negócios, talvez ainda na fase de preparação.

### Invertida

Ambição frustrada, vaidade, cobiça, extorsão, usura. Também pode significar ter habilidade, no sentido da mente engenhosa voltada para a astúcia e a intriga.

---

## Nove de Ouros

**Código:** pe09

**Palavras-chave:** independência, conforto, segurança, realização

### Na imagem

Uma mulher, com um pássaro pousado no pulso, está no meio de muitas parreiras no jardim de uma casa senhorial. É um grande domínio, que sugere fartura em tudo. Talvez seja dela, e mostra bem-estar material.

### Significado

Prudência, segurança, sucesso, realização, certeza, discernimento.

### Invertida

Trapaça, engano, projeto frustrado, má-fé.

---

## Dez de Ouros

**Código:** pe10

**Palavras-chave:** família, herança, tradição, riqueza duradoura

### Na imagem

Um homem e uma mulher estão sob um arco que dá entrada a uma casa e a um domínio. Uma criança os acompanha e olha curiosa para dois cães que se aproximam de um velho sentado em primeiro plano. A mão da criança está sobre um dos cães.

### Significado

Ganho, riqueza; assuntos de família, arquivos, linhagem, a casa de uma família.

### Invertida

Acaso, fatalidade, perda, roubo, jogos de azar. Às vezes presente, dote, pensão.

---

## Valete de Ouros

**Código:** pe11

**Palavras-chave:** estudo, aplicação, reflexão, notícias

### Na imagem

Uma figura jovem olha atenta para o pentáculo que paira sobre as suas mãos erguidas. Anda devagar, sem perceber o que está em volta, num campo florido.

### Significado

Aplicação, estudo, erudição, reflexão. Outra leitura diz notícias, mensagens e quem as traz. Também regra, administração.

### Invertida

Esbanjamento, dissipação, liberalidade, luxo; notícias desfavoráveis.

---

## Cavaleiro de Ouros

**Código:** pe12

**Palavras-chave:** responsabilidade, constância, trabalho, utilidade

### Na imagem

Ele monta um cavalo lento, resistente e pesado, e o seu próprio aspecto combina com o cavalo. Mostra o seu símbolo, o pentáculo, mas não olha para ele. Atrás, um campo arado.

### Significado

Utilidade, prestatividade, interesse, responsabilidade, retidão, tudo no plano normal e exterior.

### Invertida

Inércia, preguiça, um descanso desse tipo, estagnação. Também placidez, desânimo, descuido.

---

## Rainha de Ouros

**Código:** pe13

**Palavras-chave:** generosidade, segurança, cuidado, abundância

### Na imagem

Ela está sentada num trono, num jardim florido, e olha para o pentáculo no colo. O rosto sugere grandeza de alma e também uma inteligência séria. Contempla o seu símbolo e talvez veja mundos nele. Um coelho aparece no canto.

### Significado

Opulência, generosidade, magnificência, segurança, liberdade.

### Invertida

Mal, suspeita, suspense, medo, desconfiança.

---

## Rei de Ouros

**Código:** pe14

**Palavras-chave:** prosperidade, competência, solidez, sucesso nos negócios

### Na imagem

O Rei está sentado num trono enfeitado com cabeças de touro, cercado de cachos de uva, com o pentáculo no joelho. O rosto sugere coragem, mas com certa tendência à letargia. Em todo o naipe, o símbolo é um disco com o pentagrama, que representa os quatro elementos na natureza humana. Em muitos baralhos antigos, este naipe era o das moedas, o dinheiro.

### Significado

Valor, inteligência que realiza, talento para os negócios e para o intelecto comum, às vezes dom para a matemática; sucesso nesses caminhos.

### Invertida

Vício, fraqueza, feiura, perversidade, corrupção, perigo.
