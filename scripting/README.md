## Scripting 0.3.358

- Setas de vento maiores e centralizadas pelo centroide da geometria; pontos centrais, marcas a cada 2 horas, traçado reto por amostra horária para conservar picos intermediários.
- iOS 27+ e Scripting 3.2.2+: os dois alvos de toque mantêm a mesma divisão e aceitam ações nativas via shortcutIndex. Configure o primeiro item como Abrir App → WeatherGraph; o segundo como Abrir App → Calendário. Sem a configuração, mantém o link anterior e sua recarga. A ação nativa abre o app diretamente sem acionar a recarga manual do script; a recarga automática continua sujeita ao iOS.

## Scripting 0.3.357

- Traçado do vento em segmentos retos, #FF0000 opaco, com marcadores nos horários pares: seta angular para direção observada, ponto para calmaria ou direção indisponível. Na moldura 2, gotas e raios 41% maiores e contorno da probabilidade de precipitação suavizado sem alterar os valores. Moldura 1 mantém a escala proporcional e a compressão aprovada.

## Scripting 0.3.356

- Restaura a compressao original da moldura 2 (charts, lembretes e contadores) sem deslocar visualmente lembretes de hoje para amanha na timeline inferior. Os nomes de hoje se comprimem antes da divisoria da meia-noite, sem cortar eventos que realmente atravessam a data. Moldura 1, soma dos contadores por cor, clima e dados permanecem iguais a 0.3.355.

## Scripting 0.3.355

- Barras de chuva em primeiro plano sobre o UV: a tinta UV e recortada somente na area de sobreposicao, preservando alturas, posicoes, cores, demais camadas e escalas dos dois quadros.

## Scripting 0.3.354

- Curvatura real dos picos de rajadas, com tangente horizontal nos extremos e interpolação sem overshoot, preservando cada valor de previsão, escala, cor #5C0000 e opacidade 80%. O preenchimento segue a mesma curva. A linha de probabilidade de precipitação passa à frente dos traços de vento, sem alterar sua escala ou preenchimento; setas e linha seccionada continuam #FF0000.

## Scripting 0.3.353

- Somente a linha sólida superior do vento (rajadas), com cor #5C0000, opacidade de 80% e terminação e junção arredondadas, conforme prévia aprovada. A faixa preenchida, a linha seccionada e as setas em #FF0000 permanecem iguais.

## Scripting 0.3.352

- Apenas linha e setas do vento em vermelho puro #FF0000, com opacidade integral. Demais ajustes da 0.3.351 preservados.

## Scripting 0.3.351

- Ajuste visual aprovado: guias de horario opacas (5,4), UV reforcado, curva termica opaca e mais viva, vento #710000, chuva #15BEF3, simbolos de chuva e raios 15% maiores, barras de chuva mais estreitas e contorno branco opaco #F5F5F5. Mantem a geometria dos horarios, agenda, dados climaticos e contadores da 0.3.350.

## Scripting 0.3.350

- Apenas nos quadros semanais: quando os indicadores pendentes de hoje comecam a encolher, passam uma unica vez para a proxima moldura; contadores de mesma cor e estado sao somados. Timeline inferior e vencimentos permanecem intocados.

## Scripting 0.3.349

- Restaura somente a distribuicao de lembretes da 0.3.347, conforme solicitacao. Preserva os demais ajustes do widget.

## Scripting 0.3.347 - distribuição visual dos lembretes de hoje

Quando a janela móvel deixa menos de metade do espaço para hoje, lembretes pendentes de hoje que ficariam comprimidos podem ocupar áreas livres do próximo dia. A marca “Hoje ·” mantém sua origem explícita. É apenas um rearranjo visual: nenhum horário, vencimento, categoria, cor ou registro do Apple Lembretes é alterado. Compromissos, aniversários e lembretes reais de amanhã são posicionados primeiro e nunca desalojados. Sem espaço suficiente, conserva-se a contagem por categoria, inclusive um contador “HOJE +N” em espaço livre quando o trecho de hoje é estreito. Os totais semanais permanecem registrados mesmo quando absolutamente nenhuma área comporta outro rótulo.

Validação de 35 cenas em três tamanhos de iPhone e quatro de iPad, com confronto da tinta real das legendas no Canvas e preservação dos nomes/horários de amanhã. Cenas de amanhã lotado verificadas; validação física pendente.

## Scripting 0.3.346 - clima até a borda inferior

A área meteorológica inferior passa a utilizar a borda arredondada da timeline, sem a margem interna reservada à agenda. A chuva e o UV chegam à borda; a curva térmica e o vento passam a usar a altura expandida. As nuvens, a lua, os símbolos de chuva, os compromissos, os lembretes, os bolos, as margens e a régua de horas preservam as posições. A moldura arredondada continua recortando todas as camadas, evitando invadir a legenda.

## Scripting 0.3.345 - quadros semanais mais nítidos

Reduz em 25% o raio de desfoque dos gráficos semanais fora da lente (1,2 → 0,9 na escala do canvas). Não altera a opacidade, a geometria, o destaque do dia atual, os dados, os nomes, os ícones ou a timeline inferior. Os aniversários da 0.3.344 permanecem iguais.

## Scripting 0.3.344 - bolo ao lado de cada aniversariante

Preserva a timeline sem charts, os nomes brancos e o bolo com contador nos quadros superiores. Na lista inferior, o marcador rosa passa a ser um pequeno bolo vetorial à esquerda de cada nome visível, inclusive quando dois ou mais aniversariantes dividem a mesma linha. Os lembretes comuns não mudam.

## Scripting 0.3.343 - aniversários sem charts

Na timeline, aniversários usam o mesmo marcador e tipografia dos lembretes, com nomes brancos e marcador rosa, sem fundo, moldura ou faixa de chart. Os aniversários do dia continuam agrupados na linha reservada e respeitam a meia-noite, a contagem de excedentes e os demais compromissos. Na agenda semanal, um bolo vetorial com vela substitui o círculo rosa; a quantidade real de aniversariantes fica dentro do bolo. O ícone não depende da fonte de emoji.

Validação: renderização e indicadores sintéticos em três tamanhos iPhone 4×2 e quatro tamanhos iPad extra-large, preservando a geometria dos quadros, dados, clima, cores dos eventos/lembretes e áreas de toque. Testes de aniversários e ordem das camadas com regressões atualizados à especificação atual. Os testes históricos `scripting-overflow-categories`, `scripting-chart-title-limit` e `scripting-timeline-glass-overflow` mantiveram as mesmas falhas da base 0.3.342, sem mudanças nessas regras. Teste físico no iPhone/iPad ainda pendente.

## Scripting 0.3.299 — representação solar e térmica

Os quadros e a timeline exibem uma faixa solar proporcional à intensidade, nuvens delineadas e curva térmica em tons quentes. Máximas e mínimas aparecem em branco e cinza.

## Scripting 0.3.298 — divisória na moldura semanal

A divisória de dia cobre toda a altura interna da moldura 1.

## Scripting 0.3.297 — transição dos nomes na lente

O destaque parcial usa a mesma geometria de letras, evitando cortes desalinhados quando a moldura atravessa um nome.

## Scripting 0.3.296 — lembretes na lente semanal

Os indicadores de lembretes consideram a ampliação da lente e ganham uma pequena folga das laterais.

## Scripting 0.3.295 — linha superior dos quadros

Uma linha igual à da base marca o limite superior do gráfico semanal.

## Scripting 0.3.294 — espaçamentos entre as molduras

A distância entre as molduras acompanha a folga entre a cápsula do dia e a moldura semanal.

## Scripting 0.3.293 — ampliação centralizada

A lente amplia o gráfico a partir do centro até coincidir com os limites superior e inferior da moldura.

## Scripting 0.3.292 — lente ajustada à altura dos quadros

A ampliação é calculada pela altura da moldura, com espaço interno para as nuvens. A distorção nas bordas da lente ficou mais perceptível.

## Scripting 0.3.291 — ampliação na lente semanal

A lente amplia os elementos meteorológicos e da agenda no trecho enquadrado. Os quadros recuperam a intensidade de suas cores, sem fade lateral.

## Scripting 0.3.290 — redistribuição vertical

Os quadros semanais e sua moldura ficam 3 px mais baixos em altura, e a timeline cresce 3 px para cima. As medidas usam o canvas de referência.

## Scripting 0.3.289 — fade na linha de fundo semanal

A linha de fundo dos quadros usa a mesma transparência gradual das extremidades do gráfico semanal. Os nomes dos dias são desenhados sem sobrepor as fontes normal e em negrito.

## Scripting 0.3.288 — contorno da moldura semanal

A moldura semanal é desenhada fora da máscara do gráfico e mantém o contorno completo acima e abaixo dele.

## Scripting 0.3.287 — fade apenas no gráfico

A transparência das extremidades fica restrita ao gráfico semanal e cresce até ficar sólida no centro. Os nomes e as datas usam uma base legível, com o destaque da moldura sobreposto.

## Scripting 0.3.286 — transparência nas laterais

Os nomes e números dos dias ganham transparência gradativa nas extremidades do quadro semanal.

## Scripting 0.3.285 — legibilidade dos dias

A opacidade dos nomes fora da moldura mantém um valor válido quando o Canvas do Scripting não permite ler a opacidade atual.

## Scripting 0.3.284 — destaque da moldura semanal

Os quadros fora da moldura ficam mais suaves, inclusive os nomes dos dias. A parte dos nomes alcançada pela moldura ganha nitidez e negrito. As extremidades do gráfico semanal recebem um fade discreto. Os traços da régua de horas descem mais 2 px no canvas de referência.

## Scripting 0.3.283 — conteúdo dentro da moldura 2

A agenda, os indicadores de excesso, as divisórias e os fundos da timeline acompanham o contorno arredondado da moldura.

Nos quadros, os gráficos e fundos fora da moldura 1 ficam mais discretos, preservando a legibilidade das datas.

## Scripting 0.3.282 — régua de horas

Os traços da régua de horas descem mais 2 px no canvas de referência.

## Scripting 0.3.281 — recorte das barras de chuva na timeline

As barras de chuva partem da mesma altura da faixa de nuvens e acompanham o contorno arredondado da moldura 2.

Os traços da régua de horas descem 1 px no canvas de referência, mantendo a altura dos algarismos.

## Scripting 0.3.280 — faixa de nuvens no contorno da timeline

A faixa de nuvens inicia na borda interna da moldura 2 e é recortada pelo mesmo contorno arredondado do painel.

## Scripting 0.3.279 — linha de base dos quadros

Uma linha fina marca o fim do gráfico semanal de uma lateral à outra, acima da folga que o separa da timeline.

## Scripting 0.3.278 — moldura centralizada e separação da timeline

A moldura dos quadros ultrapassa a área do gráfico em 5 px acima e embaixo. A timeline começa 6 px abaixo da moldura, com a base do painel e a régua na altura anterior. As medidas são em pixels do canvas de referência.

## Scripting 0.3.277 — encontro das molduras

A moldura dos quadros avança 2,5 px do canvas para baixo, mantendo a posição superior. O topo da timeline começa nesse novo limite, com a base do painel e a régua na altura anterior.

## Scripting 0.3.276 — temperaturas junto aos pontos da curva

Os rótulos da máxima e da mínima ficam perto dos seus pontos nos quadros e na timeline. O desenho prioriza pequenos ajustes para evitar sobreposições e mantém os pontos sem linhas de ligação.

## Scripting 0.3.275 — contraste das temperaturas na timeline

As temperaturas da timeline são compostas em uma camada própria acima do fundo solar e da curva. O conector de um rótulo deslocado usa sua própria transparência, enquanto a mínima, a máxima e a temperatura atual são desenhadas com opacidade total.

## Scripting 0.3.274 — feriados com destaque no nome

O amarelo do feriado fica no nome do dia. Os quadros e a timeline usam o fundo normal de cada dia, com as cores habituais de sábado e domingo.

## Scripting 0.3.273 — alcance vertical do fundo solar

O fundo solar parte do topo dos dois painéis. A intensidade prevista controla quanto do brilho chega à base, de um tom difuso em horas fracas a um âmbar mais presente sob sol forte. Na timeline o fundo termina na borda inferior da segunda moldura.

## Scripting 0.3.272 — fundo solar conforme a intensidade

O fundo solar dos quadros e da timeline usa a radiação solar horária prevista pelo Open-Meteo. O brilho enfraquece com a redução da radiação e ganha um tom âmbar mais forte nas horas de sol intenso. Sem radiação disponível, o desenho estima a intensidade pelo intervalo entre nascer e pôr do sol e pela nebulosidade da previsão.

## Scripting 0.3.271 — feriados e lembretes concluídos

O nome do dia de feriado recebe tinta amarela, com fundo amarelo translúcido no quadro e no trecho correspondente da timeline. O número da data mantém a tinta clara. Os círculos dos lembretes concluídos compartilham o mesmo diâmetro, com o ✓ e a quantidade ajustados ao espaço interno.

## Scripting 0.3.270 — moldura da timeline em primeiro plano

A borda da moldura inferior fica à frente da chuva, dos cards, dos aniversários e dos indicadores de excedentes. A chuva mantém a sobreposição aos cards no interior da timeline.

## Scripting 0.3.269 — escala térmica comum

A timeline usa a mínima e a máxima da mesma semana mostrada nos quadros. Assim, uma temperatura ocupa a mesma proporção da altura útil das duas curvas. Quando a timeline se estende além da semana, valores fora da escala ficam no extremo correspondente e mantêm o valor real no rótulo.

## Scripting 0.3.268 — marcas pares e ímpares na régua de horas

As horas pares, incluindo 0h, usam um traço maior. As ímpares usam um traço menor entre elas.

## Scripting 0.3.267 — acabamento das molduras e divisórias mais finas

A moldura inferior usa a curvatura e o acabamento de luz da moldura móvel, com a borda acima da régua de horas. As divisórias dos quadros ficam mais finas dentro e fora da moldura móvel.

## Scripting 0.3.266 — moldura da timeline e divisórias

Uma segunda moldura de cantos arredondados contorna o painel inferior até acima dos traços da régua de horas. As divisórias da semana usam o mesmo branco da divisória de meia-noite na timeline, com espessura maior dentro da moldura móvel.

## Scripting 0.3.265 — lembretes concluídos nos quadros

Lembretes concluídos aparecem no quadro semanal com um ✓ e uma versão mais discreta da cor da lista. Quando há vários concluídos com a mesma cor e horário, o círculo mostra o ✓ e a quantidade.

## Scripting 0.3.264 — compatibilidade entre os quadros e a timeline

O +N usa apenas os lembretes que entram na janela visual. Na timeline, os excedentes de eventos e lembretes recebem um contador para cada cor de origem. Lembretes pendentes que já começaram e pendências atrasadas aparecem no trecho correspondente da moldura. Eventos de dia inteiro simultâneos ocupam o intervalo real em faixas sobrepostas na mesma linha. As curvas usam a mesma interpolação de temperatura nas duas vistas.

## Scripting 0.3.263 — contagem pela cor do lembrete

Os círculos dos quadros contam os lembretes pela cor de origem da lista em cada horário. Listas diferentes com a mesma cor entram no mesmo contador.

## Scripting 0.3.262 — marcadores preenchidos de lembretes

Nos quadros, os lembretes têm círculos coloridos com o contador centralizado e a mesma fonte das temperaturas. Na timeline, o ponto mantém suas dimensões e passa a ser preenchido com a cor do lembrete.

## Scripting 0.3.261 — visual 4×2 no iPad extragrande

O formato horizontal `systemExtraLarge` usa os mesmos quadros semanais, clima, moldura móvel e cartões da timeline do widget médio. A área de desenho segue a proporção informada pelo Scripting para cada iPad.

## Scripting 0.3.260 — compromissos futuros na moldura semanal

Os lembretes dos próximos dias seguem a mesma referência de horário da timeline. Lembretes sem hora usam 6h como início visual. A distribuição dos contadores respeita a borda da moldura para manter os horários de cada lado.

## Scripting 0.3.259 — abreviação de sábado

O cabeçalho 4×2 exibe `SAB` junto à data.

## Scripting 0.3.258 — divisórias semanais e lembretes individuais

As divisórias do 4×2 começam na base das barras de chuva e descem até o fim do gráfico semanal, deixando a faixa dos nomes dos dias livre.

A timeline mostra lembretes pelo título individual. Os lembretes além da capacidade diária entram em +N. O toque na área da agenda abre o Calendário, e os quadros semanais mantêm as contagens por categoria.

## Scripting 0.3.257 — fundo azul de sábado

O quadro e o trecho de sábado na timeline do 4×2 usam o azul da cápsula com 28% de opacidade. A faixa da timeline termina antes da régua de horas.

## Scripting 0.3.256 — alinhamento dos contadores semanais

Nos quadros do 4×2, o contador fica à esquerda e centralizado na altura da bolinha correspondente.

## Scripting 0.3.255 — chuva sobre os cartões e cápsula de sábado

Na timeline 4×2, os cartões voltam à altura anterior. As barras de chuva de dez em dez minutos passam à frente dos cartões. Quando sábado é o dia atual, a cápsula tem fundo azul levemente translúcido.

## Scripting 0.3.254 — cores dos lembretes nos quadros semanais

Os quadros 4×2 mostram números e bolinhas separados para Financeiro e Academia, lado a lado quando dividem a mesma posição, com as cores da timeline. Eventos, clima e registros da Apple são preservados.

## Scripting 0.3.253 — grupos de lembretes locais

A timeline 4×2 agrupa duas ou mais pendências sem horário do mesmo dia em Academia, Financeiro (inclui DAS/PGDAS) ou pela respectiva lista nomeada. O toque no resumo abre os itens originais consultados no iPhone, com atalho para o Calendário Apple. Lembretes com horário continuam separados no minuto certo; atrasados mantêm a data original nos detalhes. Contagens semanais, eventos e clima não mudam. Nenhuma lista, nota, data, recorrência ou conclusão é gravada; não é usada a antiga ponte com o ChatGPT.

## Scripting 0.3.252 — chuva acima da agenda

No 4×2, a precipitação da timeline ocupa uma faixa própria acima dos cartões. As marcas continuam alinhadas à régua do tempo e preservam a cor e a altura relativas. A posição dos cartões não varia com a chuva.

## Scripting 0.3.251 — guia vertical mais visível

Somente a espessura da guia vertical de eventos e lembretes foi aumentada, de 2,4 para 5,4 unidades do desenho. As cores, a opacidade e a posição continuam iguais.

## Scripting 0.3.250 — guias de horário mais grossas

As linhas passam de 1,2 para 2,4 unidades do desenho. Cor, transparência e alinhamento à régua foram preservados.

## Scripting 0.3.249 — linhas com a cor dos cartões

As guias verticais usam a mesma cor do acento do evento ou do marcador do lembrete, mantendo a transparência e a espessura. Itens no mesmo minuto compartilham um eixo, sem sobrepor a tinta.

## Scripting 0.3.248 — guias dos horários

Uma linha vertical fina e translúcida liga os cartões de eventos e os lembretes com horário à régua inferior, no minuto exato de início ou vencimento. Itens sem horário e inícios fora da janela não ganham guia.

## Scripting 0.3.247 — translucidez dos cartões de aniversário

O preenchimento dos cartões de aniversário do 4×2 usa a mesma opacidade de 96% dos cartões de evento, permitindo que a curva térmica apareça por trás.

## Scripting 0.3.246 — agenda local no iPhone

A ponte privada com o ChatGPT foi retirada da abertura do app, do widget, dos toques e dos Atalhos. Os quadros continuam consultando os lembretes localmente, inclusive os concluídos. O projeto legado Calendar Timeline Bridge foi desativado na versão 0.1.2.

## Scripting 0.3.245 — histórico na agenda semanal

Os quadros semanais incluem os eventos que já passaram e os lembretes concluídos. Os lembretes ficam na data agendada ou, quando não têm agendamento, no dia da conclusão. A leitura adicional é local, e as ocorrências repetidas entram na contagem uma vez.

## Scripting 0.3.244 — barras mais finas na agenda semanal

As barras de eventos com horário e de dia inteiro têm 55% menos altura nos quadros semanais. As cores continuam visíveis nos horários sobrepostos.

## Scripting 0.3.243 — agenda semanal em quatro linhas

Cada dia tem faixas para eventos com horário, lembretes, eventos de dia inteiro e aniversários. Eventos simultâneos compartilham a linha com suas cores. Os lembretes usam bolinhas maiores com a contagem à esquerda, alinhada pelo centro. Itens próximos são agrupados quando os marcadores já não cabem dentro do dia.

## Scripting 0.3.242 — divisória mais espessa e mais opaca

O trecho da divisória que passa dentro da moldura móvel fica mais largo e passa a usar 58% de opacidade.

## Scripting 0.3.241 — divisória destacada na moldura móvel

As linhas de divisão entre dias ficam mais grossas na parte interna da moldura da semana.

## Scripting 0.3.240 — cores dos nomes de sábado e domingo

Nos quadros da semana, a sigla DOM fica em vermelho e a sigla SÁB em azul. As datas mantêm a tinta clara. No fim de semana, a cápsula de hoje usa um vermelho mais escuro para destacar as duas cores do texto.

## Scripting 0.3.239 — início das faixas do fim de semana

Nos quadros da semana, a cor de sábado e domingo começa na altura do gráfico, abaixo dos nomes dos dias.

## Scripting 0.3.238 — legenda de horas sobre o fundo compartilhado

As faixas de sábado e domingo terminam antes da primeira linha de marcas da régua de horas. A régua e seus números ficam sobre o fundo original compartilhado.

## Scripting 0.3.237 — fundo compartilhado dos Anéis de Passos

O widget 4×2 volta a exibir o fundo original compartilhado com os Anéis de Passos em toda a área, com o cabeçalho compacto e o acabamento da agenda mantidos.

## Scripting 0.3.236 — acabamento do widget 4×2

Dia da semana e data na mesma linha, com cápsula vermelha no dia atual. O cabeçalho compacto dá mais altura às cinco faixas da agenda. O estilo inclui fundo grafite, cartões com acentos na cor do calendário e separação maior entre a curva térmica e a faixa de chuva e nuvens.

## Scripting 0.3.235 — nebulosidade nos quadros e na timeline

Faixas brancas discretas acompanham a base da precipitação em intervalos de dez minutos. A espessura e a opacidade indicam a cobertura de nuvens. Céu aberto e dados ausentes deixam a faixa vazia.

## Scripting 0.3.234 — rótulos dos dias em branco

Os sete rótulos dos quadros usam o mesmo branco. Sábado e domingo continuam reconhecíveis pelos fundos coloridos.

## Scripting 0.3.233 — divisórias de dia mais visíveis

As divisórias dos quadros ficaram mais grossas e opacas. A linha da meia-noite na timeline tem mais contraste e permanece alinhada ao zero da régua.

## Scripting 0.3.232 — fundos dentro das margens

Os fundos de sábado e domingo respeitam as margens do widget. Os cantos superiores seguem a curva do contorno.

## Scripting 0.3.231 — fundos alinhados ao contorno

Os fundos de sábado e domingo acompanham as curvas externas do widget, preservando a divisão reta entre as datas.

## Scripting 0.3.230 — cápsula atrás da moldura

A borda da moldura passa por cima da cápsula vermelha quando as duas se cruzam.

## Scripting 0.3.229 — fundo de fim de semana nos quadros

Os quadros de sábado e domingo usam os mesmos tons da timeline. As linhas horizontais abaixo dos nomes e na base da faixa solar foram removidas.

## Scripting 0.3.228 — fundo escuro no dia atual

O fundo escuro volta ao quadro e à timeline de hoje. A data de hoje continua em uma cápsula vermelha.

## Scripting 0.3.227 — área clara contínua e sombra nas bordas

O quadro branco chega ao topo do widget. A timeline de hoje e a régua compartilham uma camada levemente translúcida com sombra nas quatro bordas. A curva e os horários ganham cores mais escuras sobre o branco.

## Scripting 0.3.226 — bordas e contraste do dia atual

O destaque claro usa uma camada contínua, com sombras suaves nas bordas. As cores dos demais dias mantêm a intensidade e a camada clara chega aos limites do dia.

## Scripting 0.3.225 — destaque do dia atual

O quadro e o trecho da timeline correspondentes a hoje recebem fundo claro translúcido com transições nas bordas. A cápsula de hoje é vermelha e os textos e a curva mantêm contraste.

## Scripting 0.3.224 — legibilidade da semana

O brilho das horas foi suavizado. As linhas de eventos, lembretes e aniversários ganharam mais separação, e as temperaturas buscam espaço perto de seus pontos.

## Scripting 0.3.223 — agenda semanal e acabamento

Os quadros incluem linhas para eventos, lembretes e aniversários. As divisórias são mais contrastantes, o fundo solar tem transições nas quatro bordas e as horas diurnas seguem a escala térmica.

## Scripting 0.3.222 — nitidez dos quadros

Os dias e gráficos fora da moldura ficam mais visíveis, preservando as cores e uma diferença discreta de intensidade.

## Scripting 0.3.221 — cores da semana e temperaturas

Fora da moldura, os quadros preservam as cores com intensidade reduzida. As temperaturas da timeline buscam espaço perto de seus pontos, com uma ligação discreta quando necessário. A curva usa interpolação visual minuto a minuto entre previsões horárias e uma escala cromática fixa em graus Celsius.

## Scripting 0.3.220 — curva e fundo solar contínuos

A curva da timeline mantém a cor sólida junto à agenda. O fundo solar mantém intensidade uniforme na vertical e transições suaves nas laterais. A refração da moldura permanece.

## Scripting 0.3.219 — contraste adaptativo e refração no 4×2

A curva, as barras de chuva e o fundo solar perdem intensidade perto da agenda. A moldura móvel refrata a curva e as barras na borda interna sem deslocar os textos, os horários ou os dados da previsão.

## Scripting 0.3.218 — janela de 24 horas e leitura do 4×2

No sábado, a semana começa na segunda para incluir o domingo seguinte. A moldura mantém as 24 horas. A cor da chuva indica a probabilidade e a altura representa o volume horário. Cada grupo de seis traços de dez minutos usa a mesma previsão horária.

O início da curva indica a temperatura estimada para agora. Os extremos procuram espaço perto dos pontos, atrás da agenda. A régua tem algarismos maiores, os títulos ganharam sombra e os contadores e a moldura têm acabamento mais suave.

## Scripting 0.3.217 — chuva atrás dos cards

Na timeline do 4×2, a chuva fica atrás dos cards junto com a curva e as temperaturas. Cada traço de dez minutos usa a cor da barra horária correspondente nos quadros.

## Scripting 0.3.216 — moldura em cores no 4×2

Nos quadros, o contorno móvel delimita a parte colorida da semana. O restante aparece em tons de cinza e só hoje tem cápsula branca.

A sombra acompanha o contorno dos algarismos e do símbolo de grau. As barras de chuva da timeline começam na base do fundo solar dos quadros.

## Scripting 0.3.215 — cores da chuva e camadas das temperaturas

Os traços de dez minutos usam a mesma cor da barra horária correspondente nos quadros. Na timeline, a chuva é desenhada sobre o preenchimento dos cards e atrás dos títulos. As mínimas e máximas ficam atrás dos cards, junto aos pontos da curva.

## Scripting 0.3.214 — vãos iguais antes das barras de chuva

A timeline 4×2 ganha altura. A distância entre a base do fundo solar semanal e o início das barras da timeline passa a ser igual à distância entre a borda inferior das cápsulas e o início das barras semanais.

## Scripting 0.3.213 — altura da timeline e fundo dos rótulos

A timeline começa na altura da linha removida do 4×2. Os cards aproveitam o espaço vertical adicional e a régua conserva a margem inferior. As temperaturas têm fundo preto mais compacto e translúcido, com contorno suave.

## Scripting 0.3.212 — rótulos da curva, moldura e chuva no 4×2

Mínimas e máximas ficam junto aos seus pontos, acima e abaixo da curva, respectivamente. Os rótulos têm fundo preto, borda fina e uma folga até o ponto. A moldura móvel e as divisórias semanais começam no topo das cápsulas e terminam na base da faixa solar. A linha isolada abaixo dessa faixa saiu. A timeline desenha traços mais finos a cada dez minutos com a probabilidade do intervalo horário.

## Scripting 0.3.211 — cápsulas e alinhamento do clima no 4×2

Dia e data são centralizados também com as métricas do Canvas nativo. A cápsula de hoje tem preenchimento branco e texto escuro. As máximas ficam abaixo da curva e as mínimas acima. Em cada painel, as barras de chuva partem de uma altura comum.

## Scripting 0.3.210 — mínima e máxima na timeline do 4×2

A curva da timeline marca a mínima e a máxima da janela móvel de 24 horas. Os valores usam a série horária e interpolam as bordas quando há previsão suficiente. Os rótulos procuram espaço perto dos respectivos pontos sem cobrir a agenda ou a régua.

## Scripting 0.3.209 — clima e agenda nos quadros do 4×2

Os dias têm cápsulas de contorno branco e uma faixa climática mais alta. A curva horária é contínua entre dias, com as mínimas acima e as máximas abaixo. As barras opacas de chance de chuva descem a partir da altura da máxima. A agenda semanal tem uma linha de eventos e outra de lembretes, centradas no meio da faixa térmica da semana. Os nomes dos itens ficam na timeline.

O fundo solar usa o nascer e o pôr do sol nos quadros e na timeline, com transição suave nas laterais. A curva e as barras da timeline ficam atrás dos compromissos. A régua numérica permanece no rodapé, de duas em duas horas. O formato extragrande conserva o desenho anterior.

## Scripting 0.3.208 — acabamento da agenda do 4×2

Os traços de chuva na timeline passam de 2,9 para 2,45 px no canvas, com as mesmas posições, alturas e cores. Os contadores +N ganham a mesma folga entre si e em relação ao cartão de aniversário. Os nomes dos dias anteriores a hoje ficam mais suaves no cabeçalho semanal.

## Scripting 0.3.207 — números a cada duas horas

Na janela de 24 horas do 4×2, a legenda inferior mostra os números das horas pares, de 0 a 22. A régua continua com marcas a cada hora e com a meia-noite em destaque.

## Scripting 0.3.206 — régua horária e acabamento do 4×2

A régua mostra todas as horas da janela de 24 horas, com marcas mais altas a cada três horas. O zero fica branco e acompanha a divisória da meia-noite, com 4 pt de folga entre a divisória e os charts de cada lado. Os cards de evento conservam a cor do calendário, com um leve acetinado no topo. A moldura móvel da semana ganha um contorno mais leve sobre o mesmo fundo dos Ativos.

O teste do 4×2 usa agenda fictícia cheia, aniversários e contadores +N em 329×155, 364×170 e 402×186 pt. Verifica as horas, as margens, o espaçamento da virada, o fundo, a cor da chuva e o movimento do enquadramento. A captura é do Canvas local.

## Scripting 0.3.204 — chuva mais nítida sobre os charts

Os traços de chuva de dez minutos ficam sobre o preenchimento dos charts, com os títulos e os marcadores na frente. A cor continua sendo a mesma dos quadros. A verificação compara o pixel do traço na sobreposição com o valor da paleta.

## Scripting 0.3.203 — escala de cores de chuva compartilhada

Os quatro períodos dos quadros e os traços de dez minutos da timeline 4×2 usam a mesma paleta, incluindo a cor neutra para probabilidade zero. Cada período semanal usa a maior probabilidade disponível no intervalo de seis horas.

## Scripting 0.3.202 — traços de chuva a cada dez minutos

A timeline 4×2 desenha um traço no meio de cada intervalo de dez minutos com chuva ao longo da janela móvel. Uma previsão horária sem dados mais finos tem o volume distribuído proporcionalmente. Os trechos com radar substituem a previsão na origem e são repartidos pelo tempo de sobreposição, preservando o volume. A cor segue a probabilidade do horário e a intensidade equivalente de 10 mm/h continua preenchendo a altura até a régua.

## Scripting 0.3.201 — espaçamento interno, chuva e aniversários no 4×2

A faixa de temperatura tem 4 pt de folga da divisória horizontal e mais 4 pt até o início da chuva e da linha vertical da meia-noite. A linha vertical termina a 4 pt da régua, cujas marcas têm 4 pt de folga dos números. As margens externas continuam em 8 pt. Temperaturas e horas usam algarismos desenhados no canvas.

Um traço de chuva por hora usa o total do intervalo. Quando há dados de radar, eles substituem os trechos correspondentes da previsão. A cor segue a probabilidade, e 10 mm/h atingem toda a altura até a régua, por trás da agenda.

O aniversário tem a quinta faixa reservada no seu dia, inclusive com +N. Os contadores dividem a faixa com o cartão de aniversário. A seleção conserva o limite diário e protege a quinta faixa das continuações de outros dias.

## Scripting 0.3.200 — régua horária inteira dentro das margens

No widget 4×2, as marcas e os números das horas são desenhados no canvas do widget. Os números têm altura conhecida e terminam na margem inferior de 8 pt, respeitando os cantos. A primeira marca da régua define o fim da área da agenda, incluindo aniversários e +N. A verificação cobre os três tamanhos 4×2 com uma agenda cheia e simula uma diferença na medição de texto.

## Scripting 0.3.199 — agenda ajustada entre a previsão e a régua

As cinco faixas do widget 4×2 usam o espaço entre o fim dos traços de chuva e o início das marcas da régua. Aniversários e contadores +N usam a mesma altura das faixas para manter a legenda livre. Os números da régua respeitam as métricas de texto do Canvas e a margem inferior do Ativos. Validado em três tamanhos com uma agenda cheia que inclui cinco lembretes, aniversário e contadores por categoria.

## Scripting 0.3.198 — folga abaixo dos marcadores de chuva

A linha entre a semana e a timeline agora fica a 8 pt da borda inferior dos marcadores de chuva, seguindo a margem dos Ativos. A faixa de temperatura e os traços de chuva ficam abaixo dessa linha e continuam alinhados com a régua de horas. A geometria da agenda continua a mesma.

## Scripting 0.3.197 — margens superior e inferior alinhadas ao Ativos

As seis divisórias dos quadros do widget 4×2 começam na margem superior de 8 pt do Ativos. Na prévia de 364×170 pt em escala 3×, a linha começa no pixel 24 do canvas. O fim da linha permanece na mesma altura. A borda inferior dos números da régua também respeita os 8 pt, medidos da base do canvas. Na mesma prévia, são 24 px em cada extremidade.

## Scripting 0.3.196 — previsão alinhada à timeline 4×2

No widget médio, mínima e máxima continuam nos quadros semanais. Quatro marcas mostram a previsão de chuva nos períodos de seis horas. A faixa acima da agenda usa as mesmas horas e coordenadas da régua, com a temperatura prevista a cada duas horas disponíveis. Os traços de chuva têm cor por probabilidade e altura por volume. A divisória da meia-noite conserva sua folga. Os títulos dos eventos e lembretes usam até 30 caracteres visíveis e podem avançar pelo espaço livre da faixa. O fundo dos Ativos e o formato extragrande mantêm o visual existente.

Verificação em Canvas nos tamanhos 329×155, 364×170 e 402×186 pt. A renderização foi comparada com avanço de um minuto e de uma hora, virada do dia e previsão incompleta. No aparelho, o Scripting solicita a próxima atualização e o WidgetKit escolhe quando executar.

## Scripting 0.3.188 - Recuperacao da fila de Lembretes

Uma falha no aparelho durante um comando agora e registrada de forma individual, sem expor dados do lembrete nem interromper os comandos seguintes. Preserva a verificacao de revisao, o diario local e as recorrencias. Teste sintetico reproduz a falha e verifica que o comando seguinte termina. Nenhuma mudanca no widget.

## Scripting 0.3.187 - Cores das gotas por chance horária

As gotas da timeline usam a mesma paleta e opacidade dos quatro retângulos,
conforme a chance da hora que contém cada gota, incluindo intervalos de radar.
Chance horária ausente conserva a cor anterior; 0% usa o tom neutro. A
probabilidade não cria gotas nem altera sua geometria ou a previsão diária.
Verificados motor e entrada do widget com host simulado; iPhone físico não
verificado.

## Scripting 0.3.186 - Chance sem barra inferior

Remove a linha de progresso sob os quatro retângulos. O percentual diário e
os retângulos permanecem nas posições anteriores. Testes sintéticos em quatro
tamanhos e verificação da timeline passaram; iPhone físico não verificado.

## Scripting 0.3.185 - Chuva integrada no quadro

Cada quadro mostra dois retângulos, a chance diária e outros dois retângulos,
com uma linha logo abaixo preenchida proporcionalmente à chance diária. Sem
chance conhecida, a linha permanece neutra e o percentual é substituído por
um traço. Os quatro períodos e suas fontes não mudam. O ícone diário volta
entre as temperaturas com suas cores térmicas. Comparação e testes em Canvas
simulado em quatro tamanhos; não houve verificação física no iPhone.

## Scripting 0.3.184 - Chance diária entre as temperaturas

Uma gota discreta e o percentual diário ficam entre mínima e máxima, que
mantêm suas cores térmicas; os quatro retângulos ficam sozinhos abaixo. O
percentual usa a mesma escala de cinza e azul dos períodos, de 0 a 100%.
Percentual desconhecido continua com traço. Testes sintéticos cobrem quatro
tamanhos, percentuais extremos e ausência de dados; sem validação em iPhone.

## Scripting 0.3.183 - Quatro períodos de chuva

Os indicadores passam a quatro períodos locais: 00–06, 06–12, 12–18 e
18–24. Cada cor usa o pico de probabilidade horária dos dados de clima já
carregados; chuva localizada reconhecida pelas gotas continua indicada quando
falta chance horária. O percentual diário, fontes, cache e gotas não mudam.
Testados limites de períodos, radar, ausência de dados e quatro larguras em
Canvas simulado; a aparência e a atualização no iPhone não foram verificadas.

## Scripting 0.3.182 - Altura da moldura superior

A moldura de vidro superior cresce simetricamente, sem mover seu centro ou
conteúdo. Nas larguras de 329, 364, 402 e 715 pt, cada borda avança,
respectivamente, 1,36, 1,45, 1,57 e 1,07 pt, preservando 1 pt de folga
da área inferior. Chuva, divisória, recorte inferior e toques permanecem.
Comparação sintética com chuva e cinco horários em domingo, segunda e sábado;
sem verificação física no iPhone. Os testes históricos de moldura inferior e
centragem da meia-noite falham igualmente na base 0.3.181.

## Scripting 0.3.181 - Evidência de chuva por período

Quando uma posição de chuva horária ou radar desenharia gotas, mas falta a
probabilidade horária correspondente, o período recebe um azul discreto se não
houver probabilidade positiva disponível nele. A indicação não inventa valor;
0% horário válido continua distinto de ausência de dados. A chance diária e as
gotas permanecem independentes. Testes sintéticos cobrem quatro larguras,
limites dos períodos, meia-noite, radar e dados ausentes; iPhone não verificado.

## Scripting 0.3.175 - Faixas de chance de chuva

Cinco traços nos quadros indicam o pico de chance horária por período. Cinza escuro indica ausência de previsão; o percentual diário aparece apenas se vier do resumo diário, sem inferência a partir das horas. A previsão horária abaixo continua igual.

## Scripting 0.3.174 - Topo das letras dos dias

A primeira linha usa o topo visível da palavra do dia para alinhar palavra e data ao início da divisória. A posição do clima continua calculada com a reserva anterior, sem deslocar a segunda linha, a chuva ou as divisórias.

## Scripting 0.3.173 - Nomes sem sobreposição

- Títulos de eventos e lembretes usam a largura medida das letras. Quando encontram outro item na mesma faixa visual, terminam antes dele, com folga e reticências, em até 29 caracteres visíveis. A fonte e os nomes de origem não mudam.

## Scripting 0.3.172 - Temperaturas na faixa central

A mínima, o ícone e a máxima são centralizados juntos na faixa entre a data e as gotas. A faixa reserva a caixa inteira da data, mantém folga dos dois lados e garante que a pintura da linha do clima fique dentro dela.

## Scripting 0.3.171 - Folga das gotas nos quadros

A primeira linha cresce de 34 para 36 unidades. A divisória semanal começa no topo da tinta das letras e termina na base das gotas, pelo menos 1 pt acima da moldura. São preservados os dois intervalos iguais, a posição horizontal das divisórias e a chuva da timeline.

## Scripting 0.3.170 - Ajuste fino das gotas e lembretes

As gotas dos dias respeitam o tamanho de uma gota da timeline, não o comprimento da coluna. Lembretes usam círculo vazado e fonte fixa; texto estreito recebe reticências sem ser espremido.

## Scripting 0.3.169 - Chuva e contraste da agenda

As gotas ampliadas reservam pelo menos 23 unidades na terceira linha, mantendo o glifo e as cinco faixas de horário. Data e temperaturas sobem para abrir espaço. As folgas entre as três linhas são iguais pela área visível; o conjunto fica centrado na divisória e reserva a mesma altura em dias secos. Na timeline, eventos ganham fundo mais forte. Lembretes perdem o retângulo: texto branco opaco e ponto opaco na cor da lista, com diâmetro medido pela altura do texto. A divisória da virada é composta por último, sem mudar sua posição.

## Scripting 0.3.168 - Terceira linha de chuva

A primeira linha passa de 37 para 34 unidades. Mínima, ícone e máxima sobem juntos. A terceira linha reserva espaço mesmo sem chuva e distribui as cinco faixas por todo o quadro. O mesmo glifo cresce de 24% a 36% do tamanho nominal do ícone com a curva anterior de intensidade. A grade e o recorte da legenda mantêm a referência da 0.3.167.

## Scripting 0.3.167 - Chuva por horário nos quadros da semana

O ícone de cada dia reserva cinco posições da esquerda para a direita, pelo início local da hora de chuva: 00–05, 05–10, 10–15, 15–20 e 20–24, sem incluir o fim. Uma gota por faixa usa o pico de volume horário ou taxa, a partir de 0,1 mm/h. A altura cresce com a raiz quadrada da intensidade até 10 mm/h, de 15% a 22,5% do tamanho nominal do ícone. Probabilidade isolada e lacunas não geram gotas. Sem cobertura horária, o símbolo original permanece e a ausência de gotas não garante tempo seco.

## Scripting 0.3.166 - Lembretes financeiros por dia

Antes de reservar linhas e calcular o +n, cada dia prioriza a lista Boletos e títulos com boleto, fatura, pagar ou pagamento. Cada grupo conserva a ordem recebida, com pendências de dias anteriores anexadas pela consulta de atrasados. O atraso continua sinalizado. A API Reminder não documenta a ordem visual do Calendário.

## Scripting 0.3.165 - Prioridade dos lembretes atrasados

A seleção de cada dia reserva espaço para os lembretes atrasados antes dos demais lembretes. Dentro de cada grupo continuam valendo a preferência por horário definido, a ordem cronológica e os empates estáveis.

## Scripting 0.3.164 - Contadores por categoria

Os contadores de lembretes e eventos usam retângulos opacos em verde-água e vermelho suave, com texto escuro. Aniversários mantêm a moldura multicolorida. Todos continuam na camada superior da timeline.

## Scripting 0.3.163 - Faixas de fim de semana na timeline

As faixas de 9% de opacidade passam do cabeçalho para a área dos gráficos, acima do brilho solar e abaixo dos compromissos. Cada cor acompanha o respectivo dia até a meia-noite local, inclusive à noite.

## Scripting 0.3.162 - Fim de semana

O sábado usa o turquesa do anel de calorias. Os quadros de domingo e sábado recebem a cor do dia com 9% de opacidade atrás do vidro, das divisórias e das duas linhas.

## Scripting 0.3.161 - Gradação fria

O branco fica em 20 °C. Aos 19 °C já aparece azul claro, que se intensifica gradualmente até a cor original de 0 °C. Acima de 20 °C a escala permanece igual à da 0.3.160.

## Scripting 0.3.160 - Escala de temperatura

Do azul claro em 0 °C, a escala chega ao branco em 18 °C e permanece branca até 20 °C. O amarelo aumenta gradualmente até reencontrar a paleta anterior em 26 °C. O brilho usa as mesmas cores com precisão fracionária.

## Scripting 0.3.159 - Vidro superior, brilho solar e temperaturas

O interior do vidro superior ganha contraste. A transição do brilho solar usa 10 unidades no topo e nas laterais. Entre 20 e 25 °C, a escala compartilhada fica próxima do branco e volta ao amarelo original em 26 °C.

## Scripting 0.3.158 - Contadores de excedentes

Os contadores de eventos, lembretes e aniversários usam retângulos opacos acima de toda a timeline. Quando falta espaço horizontal junto à meia-noite, ficam empilhados na mesma linha do gráfico.

## Scripting 0.3.157 - Transição superior do brilho solar

O brilho solar começa transparente no topo e usa a mesma curva suave das laterais até atingir a intensidade anterior. A noite permanece sem camada adicional.

## Scripting 0.3.156 - Temperatura na Lua

A Lua recupera a luz e a sombra da 0.3.154. Apenas o número da temperatura usa a escala térmica na Lua, com o contorno escuro anterior.

## Scripting 0.3.155 - Escala comum de temperatura

Mínimas, máximas, núcleo do Sol, parte iluminada da Lua e horas usam o mesmo grau arredondado. A escala começa no azul claro de 0 °C (#BDE7FF), passa pelo branco de 10 °C e segue a paleta solar existente a partir de 16 °C. Sem leitura, permanecem os símbolos e as cores anteriores. O fundo mantém a escala da 0.3.154.

## Scripting 0.3.154 - Fundo noturno da timeline

Os trechos noturnos mostram o fundo original do widget. O brilho diurno se dissolve até a transparência ao amanhecer e ao anoitecer.

## Scripting 0.3.153 - Timeline sem vidro inferior

A timeline usa recorte retangular nos limites anteriores, sem aro, brilho ou refração inferior. O vidro superior e o contorno externo do widget permanecem iguais.

## Scripting 0.3.152 - Cantos de domingo e sábado

O vidro superior acomoda as duas curvas na largura visível da semana e respeita a máscara externa. Os dias sem vidro continuam sem fundo adicional.

## Scripting 0.3.151 - Centralização vertical e cantos

As duas linhas de cada dia se movem juntas pelo centro visível das divisórias fixas. A timeline volta a usar o contorno arredondado do aro como recorte.

## Scripting 0.3.150 — divisórias semanais equidistantes

As seis divisórias seguem uma grade fixa de sete colunas; os dias centrais são acomodados na grade e os alinhamentos e margens externas de domingo e sábado permanecem. Limites e eixo da legenda, moldura inferior e lente são preservados. Verificação sintética em diferentes tamanhos e temperaturas, sem teste físico no iPhone.

## Scripting 0.3.149 — recorte retangular e vidro

O conteúdo da moldura inferior usa recorte retangular nos limites da própria moldura; o aro continua arredondado. A união do retângulo à máscara geral não ultrapassa esses limites. Os cantos da moldura superior ficaram um pouco mais arredondados. Na faixa da lente inferior, o fundo é ampliado e deslocado com amostras próximas para suavização e canais cromáticos discretos; o centro e os textos não são refratados. O efeito no fundo escuro é sutil na simulação e não foi testado no iPhone.

## Scripting 0.3.148 — folgas do cabeçalho e limites das horas

A folga entre a primeira linha de domingo e a primeira divisória define as folgas externas iguais das linhas de clima de domingo e sábado. As duas linhas se alinham à direita no domingo e à esquerda no sábado. A legenda de horas usa os mesmos limites por máscara, sem mover os horários no eixo temporal. Validação sintética com fontes substitutas; não houve teste físico no iPhone.

## Scripting 0.3.147 — alinhamento do cabeçalho semanal

O conteúdo de domingo e sábado se aproxima das laterais da moldura da timeline, respeitando o recorte arredondado e mantendo as temperaturas na área visível. As sete colunas, o fundo, a legenda de horas, o contraste e os toques permanecem. Comparação sintética em tamanhos variados com fontes substitutas; não houve teste físico no iPhone.

## Scripting 0.3.146 — legenda abaixo da moldura

A base da moldura inferior encontra o topo da legenda, desenhada separadamente até a margem inferior aprovada. O espaço recuperado é distribuído pelas linhas dos gráficos. No tamanho simulado de 364 × 170 pontos, a legenda desce 1,91 ponto e cada uma das cinco linhas ganha 0,38 ponto. Comparação sintética em três tamanhos, sem teste físico no iPhone.

## Scripting 0.3.145 — contraste dos gráficos e da chuva

Os blocos de compromissos e lembretes usam preenchimentos mais visíveis com as cores dos calendários; cores muito escuras recebem brilho mínimo para não desaparecer no fundo. Gotas ficam mais opacas e têm contorno escuro, assim como os raios mais claros. Dados, geometria, recortes e fundo permanecem. Comparação sintética dia/noite; não houve teste físico no iPhone.

## Scripting 0.3.144 — domingo e borda da timeline

O texto de domingo usa #F7114E, inclusive em feriados. Astros e horários que cruzam o limite voltam a ser desenhados e recortados pela moldura, mantendo a área estendida. O fundo solar começa sem fade superior; permanecem os fades laterais, inferior e noturno. Verificação sintética com elementos na borda e duas larguras; não houve teste físico no iPhone.

## Scripting 0.3.143 — timeline até a moldura

A área contínua da timeline agora alcança as laterais internas da moldura inferior. O canvas já cobria o topo e a base; a moldura, a refração e o painel superior permanecem com a mesma geometria. Horas e astros que não cabem por inteiro nos cantos são omitidos para evitar cortes e colisões. A comparação e os testes foram sintéticos; iPhone não testado.

## Scripting 0.3.142 — refração experimental

Integra a refração experimental do Glass Lab às duas molduras do widget regular, usando o fundo e a atmosfera do próprio widget. O contorno é calculado na posição atual; dados, texto, geometria e toque permanecem separados. A simulação apresenta pequenas quebras nas extremidades e o custo no iPhone não foi medido. O fundo de teste do Glass Lab não é usado no widget regular. Retorno: commit 4f053e8, versão 0.3.141.

## Scripting 0.3.141 — fundo sem linhas

Remove os dois traços acrescentados na 0.3.140 e restaura o PNG original do Ativos. A simulação de lente amostra somente o fundo e a atmosfera do próprio widget junto aos aros; máscaras cromáticas translúcidas derivadas do fundo usam composição comum. Se `screen` não estiver disponível, a camada atmosférica usa uma composição alternativa com menor intensidade. Textos, gráficos, dimensões e regiões de toque são preservados.

As referências originais foram examinadas localmente. Testes e prévias em Canvas sintético cobrem remoção das linhas, três tamanhos, dia/noite, lados e fallback sem `screen`; uma faixa colorida fictícia foi usada somente como diagnóstico. Uma medição sintética pontual da moldura inferior, com camada solar, passou de aproximadamente 46 ms na 0.3.139 para 69 ms nesta proposta; isso não mede o iPhone. O fundo real é escuro e de baixo contraste, portanto a refração pode permanecer sutil. O efeito não é Liquid Glass nativo e ainda não foi verificado no iPhone nesta versão.

## Scripting 0.3.140 — detalhe de fundo para as lentes

Com autorização do responsável, dois traços neutros discretos foram acrescentados ao fundo derivado do Ativos, um na faixa dos dias e outro no painel inferior. As lentes ampliam os próprios traços junto aos aros; o centro e os textos permanecem sem essa ampliação. A camada refratada dos traços usa composição comum e não depende de `screen`. O fundo original do Ativos permanece no projeto como reserva; se a imagem derivada não puder ser carregada, o original é usado como fallback.

As duas imagens de referência originais foram inspecionadas localmente e não integram o repositório. Prévia e testes em Canvas sintético, com dados fictícios, cobrem três tamanhos, dois horários, as extremidades das duas lentes, fallback sem `screen`, geometria e contraste do detalhe. A prévia é uma aproximação, não vidro nativo. Não houve teste físico da 0.3.140, e sua aparência e desempenho no iPhone ainda precisam ser conferidos.

## Scripting 0.3.139 — ampliação nas extremidades

As bordas das duas lentes ampliam o fundo de forma gradual; na moldura inferior, a amostragem inclui também a camada solar/noturna anterior aos textos e gráficos. Cópias vermelha e ciano derivadas do PNG compartilhado são deslocadas em sentidos radiais opostos para uma franja discreta, em vez de um traço colorido. O centro, conteúdo, dimensões e toque permanecem. Os arquivos de canal podem ser gerados com `node tools/update-chromatic-background.cjs`.

O modo de composição `screen` é documentado no Canvas do Scripting; se não estiver disponível, as sobreposições de canais e da atmosfera são omitidas e a lente básica permanece. A simulação não é vidro nativo. Uma faixa verde/amarela fictícia sobre dois fundos foi usada apenas no teste de diagnóstico, para conferir espessamento nas extremidades e centro alinhado. Comparação sintética com três tamanhos, dia/noite, lados, cantos, conteúdo e interior inferior; sem execução física desta versão.

Na medição local de Canvas, com uma camada solar sintética, a mediana de pintura da moldura inferior foi aproximadamente 16,8 ms na base e 36,0 ms na proposta, nas mesmas condições. O teste limita a 17 desenhos de imagem na moldura superior e 30 na inferior com uma camada solar. Isso não mede desempenho no iPhone.

## Scripting 0.3.138 — aros de vidro simulados

As duas molduras usam uma amostragem gradual do fundo junto ao contorno e uma franja cromática discreta. A imagem central da moldura superior e o gradiente interno inferior são preservados; os textos e gráficos são desenhados separadamente, sem essa distorção. O fundo dos dias continua sem faixa preta. A franja é uma aproximação gráfica, não dispersão óptica nativa.

O [Scripting documenta](https://scriptingapp.github.io/guide/View%20Modifiers/Liquid%20Glass/Liquid%20Glass%20Effect/) `UIGlass.clear()` e `UIGlass.regular()` para views, mas não foi comprovada a renderização dessas superfícies dentro do widget neste ambiente. O [WidgetKit descreve](https://developer.apple.com/documentation/widgetkit/optimizing-your-widget-for-accented-rendering-mode-and-liquid-glass) um tratamento distinto do fundo no modo claro/tingido. Não foi empregado vidro nativo nesta versão.

Comparação em Canvas sintético com três tamanhos, dia/noite e dados fictícios; quatro lados e cantos, centros, áreas externas, recorte inferior e geometria de toque verificados. Nos testes, as chamadas de imagem do aro superior passaram de 5 para até 9; o inferior permaneceu em até 12. Isso não mede tempo nem desempenho no iPhone. Sem simulador ou teste físico desta versão; fontes, aparência e desempenho nativos ainda requerem conferência.

## Scripting 0.3.137

O fundo do Ativos continua atrás dos quadros dos dias: removida a camada preta e seu fade introduzidos na 0.3.136. Textos, refração, contornos, painel inferior e toques preservam suas operações.

Comparação sintética de três tamanhos, dia e noite, com conferência visual do contraste e amostras idênticas no interior inferior. Sem validação física desta versão; fontes nativas e comportamento no iPhone exigem conferência no aparelho.

## Scripting 0.3.136

O fundo externo usa o PNG incorporado do Ativos, dimensionado ao widget. A faixa dos dias mantém a área de leitura preta com uma transição curta para o fundo. A refração e os aros mantêm as mesmas operações; o conteúdo e o gradiente dentro da moldura inferior não foram alterados.

Validação em Canvas sintético com três tamanhos, dia e noite: fundo, transição, geometria de toque, refração e amostras do interior inferior comparadas à 0.3.135. Não houve validação física no iPhone. O teste antigo da área de toque das horas também falha na base 0.3.135; esta alteração não modifica os toques.

## Scripting 0.3.135

Refração da moldura inferior suavizada da borda para o centro, sem emenda no fundo solar. Aro, gradiente e faixa semanal preservados.

## Scripting 0.3.134

A moldura superior mantem o perfil continuo, com cada curva limitada a 25% da altura. A moldura inferior fica intacta. A legenda e os charts descem, e as nuvens sobem sem tocar nas temperaturas.

## Scripting 0.3.133

Mesmo contorno continuo nas duas molduras. A inferior espelha o raio de baixo no topo; a movel usa a mesma curva em escala para caber no cabecalho.

## Scripting 0.3.132

Titulos dos charts com no maximo 40 caracteres visiveis, contando as reticencias. Nomes originais no calendario e nos lembretes sao preservados.

## Scripting 0.3.131

Linha de virada centralizada entre a base das nuvens e o rotulo 0h, mantendo a posicao horizontal de meia-noite e o mesmo material.

## Scripting 0.3.130

Moldura movel 1,5 ponto mais alta para alinhar visualmente com os divisores. Sem deslocar textos, divisores ou moldura inferior.

## Scripting 0.3.129

Os dois textos do cabecalho, os divisores da semana e a moldura movel compartilham a mesma faixa ancorada na margem superior. A moldura de baixo conserva seu contorno e posicao.

## Scripting 0.3.128

Margens verticais de 8 pontos, iguais ao Ativos 2x2. Os cantos inferiores do vidro seguem o contorno continuo do widget, sem deslocar a janela de 24 horas.

## Scripting 0.3.127

A margem de referencia e a do Ativos compacto 2x2, medida na tela do iPhone: cerca de 9 pontos por lado. A largura do widget medio nao aumenta essa margem.

## Scripting 0.3.126

No tamanho medio, os quadros e a moldura inferior seguem a margem do Ativos calculada para o tamanho real. A timeline mantem uma folga interna sem alterar altura ou duracao.

## Scripting 0.3.125

Timeline mais estreita, sem mudar altura nem janela de 24 horas. O fundo solar/noturno e os elementos ficam dentro da moldura inferior; fora dela, o fundo e preto.

## Scripting 0.3.124

Mais margem nas duas laterais da moldura inferior, sem alterar sua altura.

## Scripting 0.3.123 - vidro na timeline e indicadores em primeiro plano

Moldura de vidro independente da faixa dos dias ate a regua das horas. O texto de +N fica acima dos charts sem alterar os retangulos.

## Atualização 0.3.122 - cabeçalho preto e fade mais curto

Fundo preto uniforme atrás dos dias da semana. O gradiente solar e noturno começa abaixo dos quadros, com transição vertical mais curta. A moldura de vidro e os fades laterais permanecem.

## Atualização 0.3.121 - folga abaixo das nuvens

Gotas e raios começam um pouco abaixo das nuvens, sem mexer nos astros, nas nuvens ou na escala das gotas.

## Atualização 0.3.120 - prioridade aos títulos de hoje

Os títulos de hoje atravessam a meia-noite sem ceder espaço aos charts de amanhã. Se títulos de hoje se sobrepõem, o do chart que começa primeiro fica na frente. A duração e a posição dos charts não mudam. A transição superior do fundo começa na borda inferior do quadro de hoje, com a mesma espessura de fade.

## Atualização 0.3.119 - cores dos itens ocultos

Os retângulos de eventos e lembretes acompanham as cores dos itens ocultos na ordem dos horários, da esquerda para a direita. Cada item ocupa a mesma fração; cores iguais e consecutivas formam uma faixa contínua. Aniversários mantêm a borda arco-íris. O gradiente solar também fica transparente aos poucos nas laterais do nascer e do pôr do sol.

## Atualização 0.3.118 - indicadores por categoria

Itens que não cabem na timeline aparecem em retângulos iguais e separados: +N E. (eventos), +N L. (lembretes) e +N A. (aniversários). Eventos usam vermelho e lembretes, azul, com preenchimento translúcido e filete à esquerda. O último usa o fundo branco translúcido e a borda arco-íris dos aniversários. Categorias sem itens ocultos não aparecem. A faixa de clima sobe como um todo para ceder espaço aos charts e aos títulos. Na timeline, só a virada do dia tem linha vertical, com a cor, a espessura e o recuo dos divisores da semana.

## Atualização 0.3.117 - fundo contínuo sob os astros

A faixa solar e noturna passa pelo cabeçalho e pela timeline em uma única camada, sem corte na junção. O fundo de reserva também entra gradualmente. A paleta por temperatura não muda.

## Atualização 0.3.116 - um só gradiente térmico diurno

Sol, brilho da faixa e horas diurnas usam a mesma escala de temperatura da previsão. Laranja forte perto de 30 °C e vermelho vivo nos dias mais quentes. A noite e o fade contínuo permanecem como estavam.

## Atualização 0.3.115 - luz contínua na faixa dos astros

O degradê solar usa a mesma pintura acima e abaixo dos astros, sem a emenda onde começavam as antigas faixas sobrepostas. A borda superior, o fundo noturno e os ícones ficam como estavam.

## Atualização 0.3.114 - transição única para dia e noite

Preto e amarelo entram a partir da mesma altura, com uma faixa de transição um pouco mais longa para baixo. Cada trecho usa só a sua cor, sem sobreposição entre dia e noite.

## Atualização 0.3.113 - amarelo na transição do fundo

O amarelo começa onde o fundo escuro da faixa semanal passa a clarear. O degradê segue sem emenda até a área dos astros, mantendo o vidro e os rótulos por cima.

## Atualização 0.3.112 - degradê solar mais alto

O fundo escuro volta a preencher a timeline como antes. O degradê amarelo sobe até o topo dessa área, sem invadir a faixa semanal. A fonte e a moldura móvel são mantidas; as divisórias continuam visíveis quando ficam sob o vidro.

## Atualização 0.3.111 - fonte do sistema e alinhamento da semana

Os títulos dos charts usam a fonte nativa do iOS no lugar da Helvetica Neue. Os divisores seguem o meio do vão visual entre os blocos de texto e clima, sem deslocar os dias ou a moldura de 24 horas. Na timeline, o fundo compartilhado começa na altura do topo do degradê solar.

## Atualização 0.3.110 - divisórias da semana

Uma linha vertical fina entre cada par de dias na faixa superior. As linhas ficam atrás da moldura móvel, sem alterar o vidro, os textos ou a timeline de 24 horas.

## Atualização 0.3.109 - contraste nos dias da semana

Somente a faixa superior ganha um fundo quase preto, esmaecido na direção do fundo original. O vidro da janela móvel, a tipografia, os ícones e a timeline inferior são preservados. A refração continua usando o fundo compartilhado original, sem refratar os textos.

## Atualização 0.3.108 - vidro na moldura superior

A janela móvel da semana ganha vidro neutro, centro translúcido e refração discreta nas bordas. A timeline inferior não muda.

## Atualização 0.3.107 - aniversários na última linha

Aniversários são avaliados depois dos outros itens do dia. Só aparecem na última linha, quando ela estiver livre e houver espaço dentro do limite de cinco charts.

## Atualização 0.3.106 - divisória de meia-noite

A linha de mudança de dia usa a mesma espessura da linha de evento, com cinza um pouco mais visível. Horário e posição da divisória, moldura e outras linhas são preservados.

## Atualização 0.3.105 - linhas independentes na virada do dia

O texto que passa da meia-noite não reserva linhas no dia seguinte. Um evento pode começar na primeira linha livre; a legenda da véspera só é limitada se encostar no próximo chart. Eventos noturnos reais mantêm sua duração.

## Atualização 0.3.104 - degradê solar atrás dos astros

O fundo solar sobe até o topo visual dos astros, com uma borda suave. O degradê abaixo e os horários de dia/noite ficam como antes, sem trazer de volta o traço grosso.

## Atualização 0.3.103 - duração real dos charts

Os charts não são prolongados artificialmente até as 06h. Itens de dia inteiro, incluindo aniversários, acompanham a data civil e terminam à meia-noite. Eventos com horário mantêm a duração real, inclusive quando atravessam a virada do dia.

## Atualização 0.3.102 - virada do dia mais nítida

A divisória vertical de meia-noite ganhou contraste, mantendo a mesma largura, posição e cor. A grade horária, o degradê solar e as áreas de toque não mudaram.

## Atualização 0.3.101 - faixa solar sem traço

O traço solar grosso deixa de ser desenhado. O degradê amarelo do dia, as posições dos elementos da timeline e a divisão entre os toques de clima e calendário não mudaram.

## Atualização 0.3.100 - indicação de itens extras mais legível

O indicador +N volta ao retângulo sólido, com fundo discretamente mais claro e número branco. Ele permanece com o mesmo tamanho e na última linha, sobre o chart. A janela móvel de 24 horas mantém seu efeito de vidro.

## Atualização 0.3.98 - janela de 24 horas com efeito de vidro

A janela móvel do cabeçalho refrata levemente o fundo do widget, com um brilho discreto na borda. Os dias, as temperaturas e o tempo coberto permanecem iguais. O efeito é desenhado no Scripting e não refrata o papel de parede do iOS. Em aparelhos sem suporte ao degradê, a janela mantém uma versão translúcida simplificada.

## 0.3.42 — aniversariantes acima da chuva

## Atualização 0.3.45 — primeira carga e diagnóstico

Corrigida uma espera ilimitada reproduzida em resposta HTTP com corpo travado.
O diagnóstico no app agora separa preparação de dados, pedido de apresentação e
callbacks Canvas. Registra também volume raster estimado, sem eventos/lembretes.
A causa da tela preta relatada em outros aparelhos ainda precisa dos respectivos
registros. Não há validação física nem promessa de corrigir qualquer tela preta.
Atualize o mesmo projeto remoto, sem apagar dados. Abra o projeto no Scripting
para consultar os diagnósticos locais; a primeira camada concluída não atesta o
widget completo. Visual e comportamento normal permanecem iguais.


## Atualização 0.3.44 — desenho otimizado, visual preservado

Removidos validadores da seleção diária aposentada e a limpeza de armazenamento
que ainda era repetida em cada carregamento. As preferências antigas são ignoradas;
os intents de compatibilidade continuam abrindo o Calendário. Nenhuma mudança nas
áreas de toque, atualização, geometria, cores, fontes ou ordem de desenho.

O replay Canvas evita atribuições de estilo redundantes. Dez comparações sintéticas
pixel a pixel passaram, incluindo o caminho com agrupamento raster. Nesse caminho,
16.198 atribuições caíram para 1.802. Isso não representa um ganho de 89% no tempo
nem um teste físico do iPhone. Os registros de diagnóstico existentes permanecem.
Atualize o mesmo projeto remoto na branch `scripting`, sem apagar dados/reinstalar.


Os nomes dos aniversariantes agora são compostos depois das barras opacas de chuva, então permanecem legíveis quando as barras atravessam a faixa térmica. A posição, o centro vertical, o agrupamento por dia e a renderização única do texto foram preservados. O rótulo de amanhã continua no recorte desfocado quando a regra existente de blur está ativa; guias de início, divisórias e outros elementos de primeiro plano continuam sendo desenhados depois. A agenda e seus charts não mudam.

Validação sintética em 00:00, 06:00, 12:00, 18:00 e 23:59 com barras azuis opacas cruzando os nomes de hoje e, quando visível, amanhã. O teste confirma que cada nome é desenhado uma vez, fica acima das barras, mantém os mesmos limites de texto da 0.3.41, e que seleção de eventos/lembretes permanece igual. Prévia comparativa e registro em `docs/previews/calendar-timeline-birthday-rain-layer-0.3.42.png`, `docs/previews/calendar-timeline-birthday-rain-layer-detail-0.3.42.png` e `docs/birthday-rain-layer-0.3.42.json`. `npm run test:scripting` e `npm run check:scripting` validam localmente. A imagem usa Canvas e fonte substituta; não é teste físico no iPhone.

## 0.3.41 — aniversários na faixa térmica

Os nomes de aniversariantes agora são desenhados sobre a curva térmica, centralizados verticalmente pelo centro visível do texto e atrás dos gráficos e títulos de eventos/lembretes. A causa de aniversários ausentes era a seleção em `chooseItems`: o grupo só era adicionado se sobrasse uma linha de gráfico. A nova camada não reserva linhas nem aumenta a contagem que determina a geometria dos gráficos. Com seis linhas de eventos ocupadas e lembretes em espera, três aniversários sintéticos continuam visíveis e a seleção de eventos/lembretes permanece idêntica à 0.3.40.

O deslocamento anterior de `−4 px` e a caixa de texto de `1,2×` a fonte deixavam a tinta visual acima do centro da faixa. A caixa agora é centralizada e recebe correção óptica medida por tamanho de fonte. Grupos de datas adjacentes reservam espaço horizontal um do outro, sem sobreposição; nomes continuam recortados pelos limites arredondados do widget. Em 23:59, a pequena porção restante do dia não suprime o rótulo.

Validação sintética em 00:00, 06:00, 12:00, 18:00 e 23:59: três nomes no mesmo dia, aniversário do dia seguinte, grade cheia, seleção de eventos/lembretes antes/depois, contagem de linhas, ordem da curva/camada/gráficos, limites de clipping, não sobreposição dos grupos e centro de pixels de texto medido a **0,06 px** do centro da faixa no Canvas local. A fonte Open Sans e o renderer desktop são substitutos: isso não verifica SF Pro nativo nem o desenho físico do iPhone. [Comparação completa antes/depois](../docs/previews/calendar-timeline-birthday-thermal-0.3.41.png), [detalhe da curva](../docs/previews/calendar-timeline-birthday-thermal-detail-0.3.41.png) e [registro de medidas](../docs/birthday-thermal-0.3.41.json). `npm run test:scripting` e `npm run check:scripting` validam a versão. A atualização do widget continua sob controle do iOS.

Atualize pelo [projeto Calendar Timeline na branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), preservando os dados existentes.

## 0.3.40 — borda direita da moldura alinhada à virada

A borda direita **realmente desenhada** do quadro de hoje agora coincide com a linha vertical da mudança do dia. A causa da diferença era que o cálculo anterior comparava a borda esquerda do cartão; além disso, o traço da moldura passa 4 px para dentro do retângulo do cartão. A nova âncora usa a geometria do traço renderizado (`card.right − 4 px`) e o centro da divisória temporal, sem mover a timeline ou a própria divisória. A borda de 6 px e a linha de virada de 8 px compartilham o mesmo centro lógico; a rasterização da divisória pode quantizar até meio pixel.

A faixa cronológica de 16 dias, largura e espaçamento dos cartões, velocidade de 45,5 px lógicos por hora, clipping, cabeçalhos, moldura contínua e cobertura completa das bordas permanecem. À meia-noite e perto das 23:59, a linha de virada e a borda correspondente podem ficar naturalmente fora da área interna do widget; o clipping existente as recorta sem forçar o quadro para dentro. Agenda, clima, gráficos, curvas, hitboxes e navegação não mudaram.

Validação sintética: alinhamento geométrico medido às 00:00, 06:00, 12:00, 18:00 e 23:59; 12 cenas cronológicas, quatro viradas locais e transições DST de primavera/outono, incluindo datas de fim de mês/ano. A comparação mostra a diferença de 146,9468 px da interpretação anterior e erro geométrico de 0 px na nova âncora; centro da divisória rasterizada a até 0,5 px. `npm run test:scripting` e `npm run check:scripting` passaram; os 16 arquivos do pacote também foram comparados byte a byte com o checkout. [Comparação visual com dados artificiais](../docs/previews/calendar-timeline-frame-right-alignment-0.3.40.png) e [registro de medidas e verificações](../docs/header-right-frame-alignment-0.3.40.json). Fontes desktop e renderização sintética não reproduzem exatamente o iOS; não houve teste físico. A cadência de atualização continua sob controle do iOS.

Atualize pelo [projeto Calendar Timeline na branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), preservando os dados existentes.

## 0.3.39 — faixa superior contínua nas bordas

A faixa superior agora modela 16 dias em sequência local: oito anteriores, hoje e sete seguintes. O motor pinta os cartões que cruzam o viewport e mantém hoje como referência mesmo quando está fora da tela. A largura e o vão de cada cartão continuam calculados com a geometria aprovada de sete cartões. A causa do vazio era mover somente sete datas fixas junto com a timeline. Às 00:00 e 23:59 a âncora temporal coloca o cartão de hoje na borda ou parcialmente fora da tela; a correção mantém essa âncora, e os dias cronológicos vizinhos preenchem a região visível.

Todos os cartões usam o mesmo deslocamento de **45,5 px lógicos por hora**, o mesmo clipping externo e a mesma moldura contínua do dia atual. A fileira é gerada com aritmética de dias civis locais, inclusive na virada de data/DST. A primeira carta que aparece à esquerda alinha as duas linhas pela direita; a última visível alinha pela esquerda; as cartas internas permanecem centralizadas. A consulta local de eventos/lembretes fica no intervalo já existente. A solicitação Open-Meteo passa a incluir oito dias anteriores para acompanhar os cartões extras; o horizonte futuro, a timeline inferior e seus dados/layout não mudam.

Validação sintética: os cinco horários pedidos (00:00, 06:00, 12:00, 18:00 e 23:59) cobrem ambas as bordas com no máximo o intervalo normal entre cartões. Foram testadas datas locais, virada de dia/mês/ano, horário de verão de primavera e outono, posição e velocidade da faixa, continuidade da moldura, curvas/gap, alinhamento das linhas, charts, hitboxes e navegação. [Comparação visual antes/depois com dados artificiais](../docs/previews/calendar-timeline-moving-header-0.3.39.png) e [registro completo](../docs/moving-header-0.3.39.json). A fonte desktop e o renderizador Canvas são aproximações: não houve teste físico no iPhone; o iOS decide quando renderizar novamente.

Atualize pelo [projeto Calendar Timeline na branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), preservando os dados existentes.

## 0.3.38 — quadros acompanham o relógio da timeline

Os sete quadros superiores agora deslizam horizontalmente junto com o mesmo eixo temporal da timeline. A borda interna esquerda do quadro de hoje acompanha a divisória da próxima meia-noite local: `x + 4 = temporal.midnightX` no canvas lógico. No canvas atual de 1092 px, isso move todos os quadros **45,5 px por hora**. A sequência continua sendo três dias anteriores, hoje na quarta posição e três dias seguintes; os rótulos só avançam na mudança da data civil local. A parte inferior da timeline continua com seu relógio e janela existentes, sem ser recentralizada.

Os quadros que passam dos limites são cortados pela máscara arredondada externa já usada pelo `GraphView`; o motor preserva suas coordenadas completas e não substitui conteúdo por reticências. A moldura de hoje continua contínua, com **6 px**, acompanhando o quadro e a região de hoje. Divisórias e aros dos astros continuam em **8 px**. A posição respeita a duração temporal efetivamente usada na timeline, inclusive quando a próxima meia-noite fica além dos 1092 px durante a transição de horário de verão.

A alteração preserva agenda, clima, tamanhos e pesos de fonte, alinhamentos por extremidade, curvas e gap entre quadros, blur, hitboxes e navegação. A atualização ao tocar na região do Calendário continua limitada a 1,2 s antes de abrir; o refresh normal continua sujeito ao agendamento do iOS. Assim, os quadros se movem quando o widget é renderizado novamente, não como animação contínua em tempo real na tela inicial.

Validação sintética: 59 horários/estados de timeline e 12 cenas em `America/New_York`; o deslocamento dos sete quadros acompanha a timeline, com a borda de hoje a 4 px da divisória. Datas locais, meia-noite, mês/ano e ambos os limites DST foram verificados; a moldura permanece um único caminho conectado, com coordenadas recortadas ao canvas. Foram preservados o gap horizontal de 1,2287 px, 6 px da moldura e 8 px das divisórias/aros. Os testes usam dados artificiais e fontes substitutas; não houve teste físico em iPhone e o instante de redesenho continua sob controle do iOS.

Prévia lado a lado (`0.3.37` estática / `0.3.38` móvel), com dados sintéticos e horários de 00:00 a 23:59: [`calendar-timeline-moving-header-0.3.38.png`](../docs/previews/calendar-timeline-moving-header-0.3.38.png). [Registro de causa, geometria e testes](../docs/moving-header-0.3.38.json).

Atualize pelo [projeto Calendar Timeline na branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), sem apagar dados nem reinstalar.

## 0.3.37 — atualizar agenda ao tocar

O toque na área do Calendário consulta novamente eventos e lembretes e solicita recarga ao iOS antes de abrir o Calendário. A consulta tem limite de 1,2 segundo; em falha ou demora, a navegação continua e o iOS decide quando redesenhar. O clima mantém seu cache. Reteste no iPhone é necessário.

## 0.3.36 — limite de meia-noite dos lembretes

A consulta de hoje não transforma em hoje lembretes cuja data é futura, inclusive os que vencem à meia-noite de amanhã. A compatibilidade com datas-base anteriores de recorrências permanece. Atualize pelo Git da branch scripting; a confirmação no iPhone ainda é necessária.

## Atualização 0.3.35 — moldura externa de 6 px

A moldura contínua do dia de hoje agora usa **6 px do canvas lógico**. As divisórias de meia-noite, a divisória vertical do dia atual e os aros dos astros continuam com **8 px**. O motor mantém constantes independentes para esses dois traços; o recuo de layout continua em 4 px. O raio do caminho acompanha a metade da espessura da moldura e o recorte dos quadros vizinhos também usa essa metade, preservando o gap aprovado de 1,2287 px.

O ajuste altera somente a moldura externa. A geometria dos cartões, textos, ícones, legenda, faixa térmica, hitboxes, timeline, dados, curvas, cores e toques foi preservada. A moldura continua sendo um único contorno contínuo ao redor do quadro de hoje e da região móvel de hoje na timeline.

Validação sintética: 11 cenas dirigidas com 11 molduras de 6 px, 38 divisórias de 8 px e três casos de aros de 8 px; 63 cenas de curvas adjacentes com 6.396 amostras e erro máximo do gap de `9,95×10⁻¹⁴`; 56 comparações do quadro de hoje, 59 cenários de continuidade (22 junções) e 72 cenas de hitboxes. O teste compara cartões, âncoras, horários, faixa térmica e hitboxes com a geometria anterior. Não houve teste físico em iPhone/iPad.

Atualize pelo [projeto Calendar Timeline na branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), preservando os dados existentes. [Registro de causa, teste e pacote](../docs/frame-outline-0.3.35.json).

## Atualização 0.3.34 — espessura estrutural de 8 px

As linhas estruturais do Scripting agora usam **8 px do canvas lógico**: a moldura contínua que abraça o cartão central de hoje e sua região móvel da timeline, as divisórias de meia-noite e os aros de lua nas viradas. A causa da diferença era o caminho da moldura, que usava `scaleVertical(3)` (3,161 px lógicos), enquanto divisórias e aros recebiam `DAY_BOUNDARY_LINE_WIDTH` (4 px). A moldura agora usa `dayBoundaryLineWidth()` como os outros traços. O recorte dos quadros vizinhos considera metade da nova espessura mais o gap aprovado, para não cobrir a borda nem alterar esse gap. `DAY_BOUNDARY_LAYOUT_INSET` continua em 4 px para manter as âncoras existentes dos cartões e da timeline.

O ajuste é somente no Calendar Timeline Scripting. O Scriptable original, `main`, Android, a faixa superior móvel de três dias antes/hoje/três depois, seu avanço na data local, timeline contínua, alinhamentos por extremidade, dados, curvas, cores e toques permaneceram intactos. 8 px é medida no canvas de 1092×510; no widget médio de 364×170 isso escala para 2,67 pontos, sujeito ao renderizador nativo do Scripting.

Validação sintética: 11 datas em três horários, fim de mês/ano e transição de horário de verão; 11 molduras contínuas, 38 divisórias, três formas de aro de lua. O teste dirigido também confirma que os sete cartões, âncoras de texto, horários, faixa térmica e hitboxes permanecem iguais à 0.3.33. As 63 cenas de curvas adjacentes cobrem 6.312 amostras geométricas, com erro máximo do gap de `1,07×10⁻¹³`. O teste dirigido confere `lineWidth` e larguras de retângulo diretamente no motor; testes de moldura, curvas, cabeçalho e toques cobrem regressões. A compilação checa 11 módulos. A execução física em iPhone não foi realizada.

Atualize pelo [projeto Calendar Timeline na branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), preservando os dados existentes.

## Atualização 0.3.33 — hoje no centro dos sete quadros

Os quadros superiores passam a mostrar três datas locais anteriores, hoje na quarta posição e três datas seguintes. A faixa permanece fixa durante o dia e avança por datas civis com `setDate`, incluindo viradas de mês, ano e horário de verão; ela acompanha a próxima execução normal do widget pelo iOS. A timeline inferior continua usando seu relógio e janela de 24 horas existentes, sem ser recentralizada junto com os quadros.

A moldura branca única continua ligando o quadro central de hoje à parte móvel correspondente a hoje na timeline. A validação percorre a conexão enquanto a meia-noite se move e mantém o mesmo raio/gap das curvas adjacentes. O alinhamento agora depende da posição: no primeiro quadro as linhas 1 e 2 alinham à direita; no último, à esquerda; os cinco quadros internos ficam centralizados. Fins de semana e feriados continuam usando suas cores e dados reais, sem compensação tipográfica por nome do dia.

Foram preservados a área superior que abre Calendário, a área inferior `weathergraph://` (esquema informado pelo usuário), atualização por horário normal do iOS, ausência de refresh ao toque, Bridge removida, blur, fontes e temperaturas mín/máx. Não houve alteração de eventos, lembretes, layout da timeline, gráficos ou curva térmica.

Validação: 12 cenas de calendário em `America/New_York`, quatro transições à meia-noite, ambos os dias de transição DST, mês/ano e slots estáveis; 96 cenas de tipografia/temperatura, 672 quadros e 4.704 escalas; 63 cenas de curvas com 6.606 amostras geométricas; 59 cenas de moldura com 22 junções fechadas; 72 cenários de toques e 2.016 pontos em sete dimensões. Suíte e importação do pacote Scripting aprovadas. Preview sintético comparativo salvo na Library como `comparison(20261031-144528).png` (Library file ID `libfile_04b133f10b948191a608e9a90ac3f937`) e localmente em `work/centered-week-0.3.33/comparison.png`. Não foi executado em iPhone; a prévia usa Barlow Condensed e DejaVu Mono no lugar das fontes nativas, e a hora exata do redesenho depende do iOS.

Atualize o mesmo projeto pelo [Git da branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), sem apagar dados nem reinstalar.

## Atualização 0.3.32 — abrir Weathergraph pela região inferior

A área superior continua abrindo o Calendário por `calshow://`. A área inferior, abaixo do último chart desenhado (ou do limite reservado quando não há barras), agora usa `weathergraph://`, o esquema informado pelo usuário para abrir o app Weathergraph. As duas regiões continuam adjacentes e sem sobreposição; posição, conteúdo e desenho permanecem iguais à 0.3.31.

O esquema foi fornecido pelo usuário. Não localizei documentação pública do próprio Weathergraph que o confirme, então a validação comprova a URL entregue ao `Link` e a geometria, não o registro do esquema no iOS. O app precisa estar instalado no iPhone para abrir. Não há teste físico. `https://weathergraph.app` não foi usado como fallback: a associação publicada no domínio contempla somente caminhos `/in-app-events/*`, não a página inicial. Fontes verificadas: [site oficial](https://weathergraph.app/) e [arquivo oficial de associação](https://weathergraph.app/.well-known/apple-app-site-association).

Validação: 72 cenas sintéticas, 2.016 pontos de hit testing em sete dimensões e 24 comparações de desenho iguais à versão anterior; nos sete tamanhos, os dois `Link`s entregam `calshow://` e `weathergraph://` com a divisão preservada. A cena sem charts mantém o limite lógico estável. Sem render no iPhone; a abertura requer confirmação física no aparelho. [Registro de navegação e teste](../docs/touch-regions-0.3.32.json).

## Atualização 0.3.31 — navegação sem refresh e regiões pelos charts

Todos os toques do widget deixam de solicitar refresh: as áreas antigas de curva/horas não têm mais Button/AppIntent de atualização. O Calendário usa Link direto `calshow://`, sem iniciar o projeto, buscar dados ou aguardar preparação. Os nomes de intents antigos permanecem registrados somente como compatibilidade e abrem Calendário uma vez, sem Storage, seleção, modelo ou reload. O link legado `refresh=1` também apenas navega. Flags antigos de clima forçado ficam preservados, mas são ignorados pelo widget. A execução normal do iOS continua carregando os dados locais e solicitando a próxima atualização; não foi aplicada outra otimização do modelo.

O divisor é a borda inferior do último chart efetivamente desenhado, considerando suas coordenadas finais, segmentos entre dias, overflow e eventual contorno externo. Uma região vai do topo do desenho até esse limite e abre Calendário; a inferior fica reservada ao Weathergraph. Sem charts visíveis, usa-se o fim lógico reservado ao bloco de eventos (388,5266 no canvas atual), estável nos cenários testados. Os alvos são adjacentes, sem sobreposição de área, escalados pela mesma transformação do desenho em iPhone/iPad. Nenhum retângulo colorido foi acrescentado ao widget; as cores da prévia são guias de hitbox.

**Pendência específica: Weathergraph.** Não foi localizada uma rota verificável de abertura da tela principal na documentação pública/FAQ ou neste projeto. O arquivo oficial de associação de links identifica o app, mas cobre apenas `/in-app-events/*`; não foi inventado um evento, um esquema customizado ou um link para a loja. A região inferior permanece sem ação até existir uma URL oficial ou um atalho de abertura existente e confirmado. Nenhum outro aplicativo a substitui; nenhum app foi instalado. Fontes consultadas: [site/FAQ oficial](https://weathergraph.app/), [associação oficial](https://weathergraph.app/.well-known/apple-app-site-association).

As duas linhas de domingo se deslocam juntas **+5 unidades de canvas**; sábado, **−5**. Alinhamento interno domingo direita/sábado esquerda, pesos, fonte 38 e demais dias permanecem. As caixas de linha conservam o mesmo eixo vertical; apenas a translação horizontal foi solicitada. Layout dos quadros, moldura contínua, curvas/gap, cores, blur, dados locais e Bridge removida permanecem.

Validação: suíte ativa aprovada, 11 módulos compilados/importados e pacote de 16 arquivos verificado. Regiões: 72 cenas, 2.016 pontos em sete dimensões e 24 comparações com operações de desenho idênticas à 0.3.30; casos vazios, um/seis itens, overflow, aniversário, fora da janela, início próximo e passagem de data. Cabeçalhos: 96 cenas/672 quadros/4.704 escalas, translação e bordas relativas verificadas, sem cortes no modelo local. Caminhos legados: 31 navegações sem preparação, refresh ou mutação de armazenamento. A conferência de moldura/curvas e fontes também passou. [Registro e hitboxes](../docs/touch-regions-0.3.31.json).

Preview com dados fictícios e fontes desktop aproximadas; sem teste físico iOS. A arbitragem exata na borda compartilhada e o momento do novo render são do sistema. A abertura do Weathergraph não foi executada, pelo bloqueio acima; o restante foi implementado e publicado no canal estabelecido.

## Atualização 0.3.30 — agenda local, sem Bridge; títulos maiores

Retirada a integração Calendar Timeline Bridge da abertura, do render do widget e do refresh. Nove módulos de configuração, sincronização, captura/upload da agenda, leitura remota, filas e processamento de comandos saíram do pacote. Os botões e o painel da ponte também foram retirados. O refresh solicita a atualização local sem esperar sincronização remota. Clima, leitura nativa de eventos/lembretes e cache local continuam funcionando; não foi aplicada outra otimização da pesquisa anterior.

Migração não destrutiva: a entrada `intent.tsx` usada por atalhos antigos informa que a Bridge foi desativada, sem ler credenciais, consumir comandos, enviar ACKs ou executar gravações nativas. Links antigos com `bridge=1`/`configure=1` chegam à tela local, sem painel de pareamento. Storage/Keychain de credenciais, journals e outboxes ficam preservados e inertes; eventos/lembretes do iPhone, dados remotos e grants não foram apagados/revogados. Caso uma importação mescle arquivos antigos, as entradas novas não importam os módulos órfãos. A mudança vale nas execuções da nova versão; atualizar código não cancela retroativamente uma execução anterior. Atualize o mesmo projeto pelo vínculo remoto, sem apagar dados nem reinstalar. O plugin iCloud e outros projetos não foram alterados.

A primeira linha dos sete quadros passa de **29 para 38** (+31%), com os mesmos pesos Avenir Next Condensed Demi Bold/Heavy e destaque adicional de hoje, sem círculo. A segunda linha conserva fontes/tamanhos/cores e mínima à esquerda/máxima à direita. O agrupamento continua centralizado horizontal e verticalmente nas caixas comuns de cada quadro; hoje segue o mesmo padrão. Domingo conserva a borda direita interna e sábado a esquerda, sem qualquer inversão dos alinhamentos. Fonte 38 deixou 5,18 unidades de folga mínima no modelo local; 40 deixou apenas 0,50 e 42 cortou conteúdo. Não se alteraram quadros, margens, raios, gap, curva/moldura contínua, charts, blur ou interações de navegação.

Validação: suíte completa aprovada, 11 módulos compilados/importados e pacote de 16 arquivos com CRC e conteúdo conferidos. A árvore de dependências de todas as entradas não inclui Bridge nem o endpoint de comandos. Testes com credenciais/filas fictícias pré-existentes verificam 20 refreshes, atalhos antigos, ausência de rede/escrita nativa, preservação de estado e leitura local. Renderer/adaptador/clima/rotas de navegação são idênticos à 0.3.29; o motor difere somente no tamanho da primeira linha. Há 96 cenas/672 cabeçalhos/4.704 escalas, 24 cenas de alinhamento, 63 cenas de curvas e 59 de continuidade da moldura.

Desempenho sintético: a intenção anterior aguardou ~3,206 s com uma Bridge artificial de 3,2 s; a versão nova não a chamou, e 20 pedidos locais somaram ~0,48 ms neste executor. Isso comprova a retirada da dependência, não mede interação nativa, desenho completo ou tempo de atualização no iPhone. EventKit/clima/desenho e escalonamento iOS ainda têm seus próprios custos; não se promete instantaneidade. Preview com dados fictícios e fontes desktop aproximadas; não houve teste físico desta versão.

[Retirada e migração](../docs/local-only-0.3.30.json) · [Métricas dos títulos](../docs/header-size-0.3.30.json). As seções anteriores descrevem versões históricas; as funcionalidades da Bridge nelas mencionadas não estão ativas na 0.3.30. Os testes antigos exclusivos da integração permanecem como histórico no Git e saíram da suíte ativa.

## Atualização 0.3.29 — faces reais e peso tipográfico

O original Scriptable usa fábricas de fonte de sistema (por exemplo, `blackRoundedSystemFont`), que escolhem família e peso nativamente. O adaptador vinha substituindo essas fábricas por nomes como `SFProRounded-Black` e `SFMono-Heavy`, enviados ao Canvas apenas como `{name,size}`. Isso não transmite a semântica de peso de sistema e depende de uma face customizada resolver pelo nome. Além disso, os títulos dos dias comuns pediam explicitamente Regular. O fallback regular observado no aparelho é uma hipótese compatível; não houve inspeção do resolvedor UIKit/SwiftUI neste executor. As prévias antigas mapeavam esses nomes a fontes desktop Bold, portanto não comprovavam a resolução real no iPhone.

A ponte agora resolve os aliases para faces públicas de iOS: Menlo Bold/Regular, Avenir Next Heavy/Bold/Regular e Helvetica Neue Bold/Medium. O mesmo resolvedor é usado em `measureText` e `fillText`, sem campos de peso não documentados e sem duplicar texto para engrossá-lo. O caminho diagonal já usa a face CondensedBlack explícita e permanece igual. Os charts que pediam Black Rounded recebem Avenir Next Heavy. O primeiro título usa Avenir Next Condensed Demi Bold nos dias comuns e Heavy em hoje, mantendo fonte **29** e sem círculo. A variante condensada permite peso real sem reduzir tamanho nem alterar os quadros; as posições são recalculadas a partir das novas métricas, com um espaço comum medido nos dois pesos. Domingo mantém a borda direita interna; sábado, a esquerda; cada bloco permanece centralizado.

Nenhuma conversão de cores, alpha, tamanho ou escala foi alterada. As diferenças de aparência entre os renderizadores também podem envolver rasterização/antialiasing; não se comprovou um defeito RGB nem se prometeu equivalência física entre eles. Raio, gap 1,2287, temperaturas mínima/máxima, moldura contínua 0.3.28, blur, movimento, Bridge e toques preservados. Não foi aplicada nenhuma proposta da pesquisa de desempenho.

Validação: todos os testes da suíte aprovados, incluindo contrato de faces até o Canvas, 96 cenas/672 cabeçalhos/4.704 escalas, 24 cenas de espaços/alinhamentos, 63 cenas de curvas e 59 de continuidade da moldura. Folga mínima no modelo desktop: 7,61 unidades. Teste raster com Barlow/Open Sans confirma maior densidade das faces fortes; isso não mede Avenir/Menlo no iOS. Comparação de comandos gravados mantém cores/alpha e geometria. Compilação/importação de 20 módulos e pacote de 25 arquivos validados.

Benchmark existente, uma rodada comparável de três repetições: motor 173,3→179,0 ms e replay local 67,7→70,1 ms; mesmas 98 camadas de desenho, 11.329 chamadas ao backend e 5,05 MB de PNGs. Variação de executor, sem inferência estatística ou extrapolação para o aparelho. A correção não acrescenta passagens de texto.

[Registro, métricas e comparação](../docs/font-weight-0.3.29.json). Preview com DejaVu, Open Sans e Barlow, dados fictícios e pesos intencionais simulados antes/depois; não reproduz o fallback físico nem executa SF/Avenir no iPhone. Fonts Barlow/OFL são somente fixtures de teste e não entram no pacote. Fontes primárias: [Canvas Scripting](https://scriptingapp.github.io/guide/Changelog/3.1.0/Canvas%20(Web%202D%20drawing%20context)/), [FontPicker/PostScript](https://scriptingapp.github.io/guide/Device%20Capabilities/FontPicker), [catálogo de fontes Apple](https://developer.apple.com/fonts/system-fonts/). Atualize pelo vínculo remoto existente, preservando dados e pareamento.

## Atualização 0.3.28 — continuidade da linha superior

A captura física enviada foi materializada e inspecionada. O vão aparece quando a divisória de meia-noite avança para a esquerda da curva inferior esquerda do quadro fixo de hoje: o traçado recortado deixava intencionalmente dois contornos separados. Agora o próprio traçado branco recebe somente a ligação horizontal entre essas extremidades, calculada pela geometria existente, sem coordenadas fixas da captura. Quando os contornos já se tocam, nenhum segmento é acrescentado. A ligação respeita o limite externo do widget no último minuto do dia.

A moldura inferior continua restrita ao período de hoje; não se retomou o perímetro completo de amanhã. Sem preenchimento adicional, segunda camada ou mudança de espessura. Curvas, raios, gap dos quadros, títulos, fonte 29, cores/negrito, mínima/máxima, blur, movimento, dados, Bridge e ações permanecem idênticos.

Validação: 59 cenas nos sete dias, antes/durante/depois do contato, último minuto, virada semanal e de ano; 21 estados com vão corrigido. Comparação com a 0.3.27 confirma todos os demais comandos e bitmaps idênticos, uma única operação de contorno branco, cobertura única da ligação e nenhuma extensão da borda inferior para amanhã. Compilação/importação de 20 módulos e pacote de 25 arquivos validados. [Registro e medidas](../docs/frame-continuity-0.3.28.json). A comparação usa dados fictícios e DejaVu Mono; a captura original foi somente referência privada. A correção não foi executada fisicamente no iPhone. Atualização pelo vínculo remoto existente, preservando dados e pareamento.

## Atualização 0.3.27 — hoje em negrito, sem disco

Removido o disco/círculo branco do número de hoje e a cor vermelha especial dos dígitos. O número usa a cor normal do respectivo dia/quadro, como o nome da semana. Ambos continuam em SFMono-Heavy somente em hoje; demais dias mantêm o peso regular. Fonte 29 preservada.

A retirada não altera as posições de palavra, número ou temperaturas, o espaço tipográfico nem as caixas de linha comuns: o disco nunca entra no avanço do texto e agora não participa da caixa visual. Mantidos os blocos centralizados, domingo pela direita e sábado pela esquerda, curvas adjacentes, gap, moldura, blur, movimento, Bridge, dados e ações.

Validação focada: 24 cenas/168 cabeçalhos comparados à 0.3.26 com posições e avanços idênticos; 96 cenas/672 cabeçalhos e 4.704 combinações de escala sem cortes; nenhuma elipse no desenho dos cabeçalhos. Nove casos da regra de blur e nove datas de hoje, compilação/importação de 20 módulos e pacote de 25 arquivos validados. [Evidências](../docs/today-no-disk-0.3.27.json). Preview com dados fictícios e DejaVu Mono; sem teste físico no iPhone. Atualize pelo mesmo vínculo remoto, preservando armazenamento e pareamento.

## Atualização 0.3.26 — curvas adjacentes e blocos centralizados

Os quadros vizinhos acompanham a mesma curva-mestra da timeline por um contorno paralelo: meia espessura da moldura mais o gap original de **1,2287 unidades**. A máscara anterior tinha uma junção divergente quando o canto direito invertia e o preenchimento do próximo quadro terminava no retângulo original. A junção agora é resolvida contra o plano paralelo da timeline; somente o canto inferior esquerdo do próximo quadro ganha o preenchimento local necessário. Nenhum quadro muda de posição, tamanho ou distância entre slots.

Regra explícita mais recente: **domingo, primeira e segunda linhas pela direita; sábado, pela esquerda**. O conjunto de texto fica centralizado horizontal e verticalmente no próprio quadro; hoje usa a mesma regra. O disco continua centrado na caixa medida dos dígitos, sem alterar o espaço tipográfico comum. A folga horizontal da segunda linha foi ajustada internamente para acomodar esses alinhamentos nos cantos externos. Fonte 29 mantida: 29,25 deixa apenas 0,54 unidade de folga no sábado com temperaturas negativas e 29,5 corta o disco; não se reduziu a fonte nem se moveram os quadros. Mínima/máxima, destaque de hoje, blur, moldura, movimento, dados, Bridge e ações permanecem.

Validação geométrica: 63 cenas (sete dias, antes/durante/depois da inversão e extremos), 6.231 amostras de offset, erro máximo do gap de 1,09×10⁻¹³ unidades, sem auto-interseções nem coordenadas divergentes. Cabeçalhos: 96 cenas, 672 quadros e 4.704 combinações de escala; folga mínima de 2,04 unidades. Verificados o centro do disco, o espaço uniforme e a ancoragem absoluta do texto. [Relatório das curvas](../docs/adjacent-curves-0.3.26.json). A comparação visual usa dados fictícios e DejaVu Mono; não houve teste físico iOS e as métricas nativas de SFMono continuam dependentes do aparelho. Atualize pelo mesmo vínculo remoto, preservando armazenamento e pareamento.

## Atualização 0.3.25 — centro medido, espaço uniforme e nova regra dos fins de semana

O disco branco é centrado na caixa medida do número vermelho, em vez da altura nominal da fonte. As métricas do Canvas são adaptadas à convenção de ancoragem reportada pelo host; essa conversão afeta somente o disco, sem mover o texto por offsets de baseline. O número vem depois do avanço do nome do dia e de um espaço tipográfico comum, medido nos dois pesos. Ligar/desligar a decoração não altera avanço, posições ou espaçamento do texto.

Nova regra explícita: **domingo, ambas as linhas à esquerda; sábado, ambas à direita**. Hoje segue a regra do próprio dia; os demais dias continuam centralizados. O alinhamento é pelas bordas do texto; o disco não entra no cálculo do avanço. Mantida a fonte 29. Para acomodar os cantos sem reduzir fonte, o recuo interno seguro é 35 unidades nos fins de semana e foram compactadas apenas as folgas horizontais ao redor do ícone da segunda linha. Temperaturas, cores, tamanhos e ícones permanecem iguais; mínima à esquerda e máxima à direita. Moldura, blur leve, timeline móvel, dados, Bridge e interações preservados.

Validação: suíte completa, 20 módulos compilados/importados, 96 cenas de cabeçalho e 4.704 escalas, mais 24 cenas focadas/168 cabeçalhos. Os testes específicos medem erro zero no centro do disco, no avanço do espaço e nas bordas de alinhamento; cobrem dias úteis/domingo/sábado com 01/11/28/31, meio-dia/fim do dia e três convenções de métricas. Folga mínima local nos cantos: 3,5 unidades. Comparação de operações/bitmaps confirma corpo da timeline inalterado.

[Medidas e diagnóstico](../docs/header-metrics-spacing-0.3.25.json) · [Limites dos cabeçalhos](../docs/header-alignment-0.3.25.json). Preview com dados fictícios e DejaVu Mono. Não houve teste físico no iPhone; a documentação do Canvas informa que medição UIKit e desenho SwiftUI podem variar ligeiramente. Atualize pelo mesmo vínculo remoto, preservando armazenamento e pareamento.

## Atualização 0.3.24 — centralização, disco de hoje e blur suave

A primeira linha passa de 28 para 29. Ambas as linhas ficam centralizadas horizontalmente no próprio quadro, inclusive hoje, com eixos de linha comuns entre os dias. A instrução mais recente substitui os antigos alinhamentos especiais de domingo/sábado; não há deslocamento vertical exclusivo de fim de semana. Hoje mantém nome e número em negrito e número vermelho. O destaque agora é um disco branco sólido atrás somente dos dígitos, sem contorno, cerca de 14,5% menor. Mínima azul à esquerda, máxima vermelha à direita, ícones e demais dados preservados.

O blur do trecho de amanhã foi suavizado: raio de 4,17 para 2 unidades locais e véu de 36% para 20%. A regra de aplicação não muda: pendências/compromissos válidos de hoje ou falha de leitura protegem o contexto futuro; itens começados hoje continuam nítidos. Moldura, movimento temporal, extensões, toques e Bridge não mudaram.

Validação: suíte completa e 20 módulos compilados/importados; 96 cenas, 672 cabeçalhos e 4.704 escalas, mais 9 casos da regra de blur e 9 discos de datas. Verificados preenchimento branco opaco antes do número vermelho, circularidade, pixels dos dígitos dentro do disco, separação do nome/temperaturas, centros das duas linhas, domingo/sábado, datas largas, meses e ano. A fonte 29 preservou ao menos 1,63 unidades de folga no raster local; 29,5 caiu para 0,13 e 30,5 cortou conteúdo. Todos os pontos de texto continuam usando caixas de linha estáveis, sem aplicar offsets de baseline UIKit.

[Geometria dos cabeçalhos](../docs/centered-days-0.3.24.json) · [Blur, disco e pacote](../docs/soft-blur-disk-0.3.24.json). Comparação com dados fictícios e DejaVu Mono: não é uma captura física nem certifica a métrica de SFMono no iPhone. Atualize pelo mesmo vínculo remoto, preservando armazenamento e pareamento; a política de atualização do iOS permanece a mesma.

## Atualização 0.3.23 — quadros em duas linhas e destaque de hoje

Removida somente a exibição da terceira linha E/L. Eventos, lembretes, contagens do modelo/painel e Bridge continuam preservados. A primeira linha passa de 25,5 para 28 em todos os quadros. Hoje usa SFMono-Heavy no nome do dia e no número, número vermelho e círculo branco de contorno somente ao redor do número; os demais dias usam SFMono-Regular, mantendo a distinção de peso e suas cores de dia/feriado. O texto de domingo mantém a borda direita alinhada à segunda linha; sábado mantém a esquerda. O círculo participa da reserva de espaço, sem deslocar esses alinhamentos de texto ou cobrir o nome.

Na segunda linha, a mínima azul fica à esquerda e a máxima vermelha à direita. Mantidos valores, tamanhos adaptativos e ícones; quando falta um extremo, aparece `--º` somente nele e o outro valor disponível permanece. O formato numérico original com dois dígitos foi preservado. Não houve alteração nas dimensões dos quadros, moldura de hoje, curvas, timeline móvel, blur, extensões, toques ou Bridge.

Validação: suíte ativa completa, 20 módulos compilados/importados, 96 cenas, 672 cabeçalhos e 4.704 combinações de escala. Cobertos hoje comum/sábado/domingo/feriado, viradas de mês/ano, dias civis de um e dois dígitos, caso isolado com um único glifo no círculo, valores negativos/ausentes, separação do círculo, ícones vetoriais/bitmap e regressão de ancoragem. Folga mínima no modelo local: 2,95 unidades do canvas; fonte 28,5 fica abaixo da reserva de 2 unidades e 29 corta o círculo de sábado. O preview usa dados fictícios e DejaVu Mono, não SFMono medido no iPhone. [Relatório e medidas](../docs/header-two-rows-0.3.23.json).

Atualize pelo mesmo vínculo remoto, mantendo armazenamento e pareamento. A execução física da 0.3.23 e as decisões de refresh do iOS continuam sem confirmação no aparelho.

## Atualização 0.3.22 — moldura somente no conjunto de hoje

A moldura branca agora envolve o quadro superior de hoje e a área da timeline até a próxima meia-noite, sem contornar a faixa de amanhã. Na 0.3.21 o stroke usava o mesmo polígono de largura integral empregado pelo fundo e pelas máscaras. A correção mantém esses fundos/máscaras e deriva somente o stroke: recorta o corpo na divisória e remove a borda compartilhada com o quadro. Quando a divisória já passou à esquerda do quadro, o contorno fica segmentado; uma ligação contínua acrescentaria uma área de amanhã ou criaria auto-interseção. O divisor existente continua responsável pelo trecho entre astro e círculo, evitando linha duplicada ou sobre texto.

Preservados movimento, fontes/posições, curvas dos quadros, marcador de virada, blur, extensões, toques e Bridge. A comparação automatizada confere todas as operações restantes, incluindo SHA-256 dos bitmaps de retângulos. Passaram 56 comparações com agenda, 77 passagens nas sete colunas e 4 casos de meia-noite/ano; a suíte de movimento também continua aprovada. [Medidas e registro](../docs/today-frame-0.3.22.json).

A captura física recebida foi usada apenas como referência privada do contorno indevido; ela não comprova a versão instalada. O preview de antes/depois contém dados fictícios e fonte substituta DejaVu Mono. A correção ainda não foi executada no iPhone; não há garantia nova de cadência de refresh do iOS. Atualize pelo mesmo vínculo remoto, preservando o armazenamento e o pareamento.

## Atualização 0.3.21 — timeline móvel e regras históricas

A timeline de 24h volta a começar no horário real de cada render. Os sete quadros ficam nas posições aprovadas, com a tipografia 25,5 e os mesmos alinhamentos internos; o toque para escolher outro dia foi removido. A migração ignora e remove somente `selected-day`, preservando agenda, lembretes, configurações e dados da Bridge. Intents antigos ainda em widgets já renderizados solicitam atualização de hoje sem selecionar uma data.

O canto inferior direito interno encolhe conforme a virada se aproxima, chega a zero e inverte pelo sinal da distância. O canto externo de sábado conserva seu contorno calibrado. Retornam a linha/círculo de mudança do dia e o blur do contexto de amanhã enquanto houver evento com horário ainda válido ou lembrete pendente de hoje (também em falha de leitura). Eventos de dia inteiro/aniversários, itens encerrados e itens somente de amanhã não ativam o blur. Charts começados hoje continuam nítidos sobre ele. A extensão histórica de lembretes começa após o meio-dia e termina às 6h de amanhã, somente para pendência elegível já devida, vencida ou sem horário; altera a cópia do desenho. Eventos mantêm a duração real. A linha verde do horário atual foi removida.

Charts abrem o Calendário pelo handoff já suportado do Scripting: preparação de dados aguardada por até 1,2 segundo, pedido de `Widget.reloadAll()` e uma única abertura `calshow://`. Offline/timeout preserva cache e navegação. O próximo render consome o pedido de clima fresco mesmo se o iOS o atrasar. Horas e curva térmica preservam o intent de atualização e a ordem da Bridge. Não há nova ação nos quadros.

`Widget.present` solicita execução após o próximo minuto; o iOS decide quando executá-la. Não há animação contínua, loop ou promessa de atualização por minuto. APIs: [Scripting Widget](https://scriptingapp.github.io/guide/Widget/Widget%20API), [AppIntent](https://scriptingapp.github.io/guide/AppIntent), [política WidgetKit](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date).

Validação: suíte ativa, importação/compilação de 20 módulos, geometria em 59 cenas UTC e 59 em America/New_York, 7 dimensões de hit areas, timeout/offline/repetição, migração e regressão do corte físico anterior. A comparação usa dados fictícios e DejaVu Mono, não captura iOS. O círculo segue a coordenada temporal verdadeira e recebe o recorte externo nas bordas do viewport; não foi movido para dentro artificialmente. SFMono físico, gestos nativos e decisões de atualização do iOS continuam sem teste no aparelho. [Registro e medidas](../docs/timeline-restoration-0.3.21.json).

## Atualização 0.3.20 — hotfix do corte físico dos títulos

A captura física da 0.3.19 mostrou todos os títulos cortados pelo topo, não apenas DOM/SAB. Temperaturas, contagens e o corpo continuavam visíveis. A validação anterior com Canvas Web não reproduziu o runtime do Scripting e foi insuficiente.

Causa no código: a 0.3.19 passou a transformar métricas verticais de fonte em offsets para texto ancorado no topo, além de posicionar grupos em contextos traduzidos. O Scripting mede com UIKit e desenha por âncoras SwiftUI; a conversão presumiu a mesma convenção do Canvas Web. Não foram registrados os valores exatos de ascent/descent retornados pelo iPhone, portanto não se atribui ao aparelho um valor de métrica inferido pela simulação.

Correção restrita ao adaptador: as posições verticais usam caixas de linha uniformes e deixam de depender de ascent/descent externos. Pontos de texto, retângulos de recorte, imagens e caminhos recebem coordenadas absolutas, seguindo o caminho de desenho da 0.3.18 que já funcionava. Mantidos os títulos 25,5, centralização das caixas de linha nos dois eixos, eixos comuns de linha, DOM direita / SAB esquerda de L2. Não houve redução adicional de fonte, deslocamento exclusivo de fim de semana ou alteração dos quadros, margens, cantos, gráficos, curva térmica, dados, Bridge ou toques.

Teste novo `scripting-header-native-anchor.cjs`: carrega o adaptador real da 0.3.19 e combina métricas de baseline simuladas com desenho ancorado no topo. A versão antiga emite os 21 títulos em Y negativo nas três seleções; o hotfix emite todos em Y positivo e igual, independentemente da convenção de métricas verticais. Na reprodução escolhida, Y passa de −14,11 para +15,04 unidades. Esses números são da simulação, não de medição no iPhone. O teste é parte da suíte ativa e teria falhado na 0.3.19.

Compilação/imports dos 20 módulos, suíte ativa, verificação visual e pacote CRC/bytes de 25 arquivos aprovados. Os 80 cenários de geometria e conteúdo continuam aprovados; a folga mínima dos glifos no raster local foi 3,12 unidades. As métricas de tinta locais agora são verificadas separadamente das caixas usadas pelo layout, evitando tratar baseline calculada como prova de pixels desenhados. [Relatório](../docs/header-anchor-hotfix-0.3.20.json).

Atualize o mesmo projeto pelo [Git da branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), sem apagar armazenamento ou refazer pareamento. A prévia de regressão usa DejaVu Mono e métricas simuladas, explicitamente identificadas; não é uma captura SFMono. O hotfix ainda precisa de reteste físico no Scripting instalado. Não há CI Scripting configurado. O pacote foi validado localmente; upload de asset de release anteriormente bloqueado por HTTP 401 não foi repetido.

## Atualização 0.3.19 — fonte menor e centralização nos dois eixos

Os sete títulos passam de 38 para **25,5 unidades** do motor (8,5 pontos no widget de 364 × 170). É o maior tamanho uniforme aprovado na busca local em passos de 0,5; 26 já invade o contorno de DOM/SAB ao centrar o conjunto. Preserva SFMono-Heavy, sem compressão de glifos nem espaçamento negativo entre letras.

Os quadros mantêm integralmente posição, largura, altura, margens e cantos da 0.3.18. Não foi aplicado o recuo lateral de 48 nem o arredondamento alternativo da proposta rejeitada. O Canvas mede os textos, compartilha as métricas das três linhas entre os sete dias e centra o bloco em X e Y no quadro visível. O ajuste de 2 unidades do traço selecionado é considerado para manter o mesmo centro visual. As linhas têm os mesmos eixos verticais em todos os dias. DOM alinha a borda direita de L1 à de L2; SAB alinha as bordas esquerdas. Contagens ficam centradas; cores e regras de feriados permanecem.

A linha de temperaturas mantém largura estável, inclusive com valores curtos, negativos ou ausentes. Sua fonte é comum aos sete dias, até 22 unidades, reduzida proporcionalmente quando a maior string ultrapassa três caracteres. Contagens usam um único tamanho comum até 17, ajustado pela maior contagem da semana; todos os valores são preservados. Os ícones conservam seu tamanho. O espaçamento entre linhas considera suas bordas reais para evitar sobreposição.

Validação: 80 cenas com hoje comum/sábado/domingo/feriado, viradas de mês/ano, temperaturas curtas/negativas/ausentes e contagens de até quatro dígitos; 560 cabeçalhos e 3.920 transformações em sete tamanhos. Centros X/Y e bordas DOM/SAB coincidiram até a precisão numérica local; menor folga até o contorno foi 1,65 unidade. A comparação completa das operações fora dos cabeçalhos, geometria dos quadros, charts, curva térmica e toques é idêntica à 0.3.18. Compilação/imports dos 20 módulos, suíte ativa, visual e pacote CRC/bytes de 25 arquivos aprovados. [Relatório](../docs/header-centering-0.3.19.json). Gerar comparação: `node tools/preview-header-typography.cjs`.

O posicionamento usa `measureText` do [Canvas nativo documentado](https://scriptingapp.github.io/guide/Changelog/3.1.0/Canvas%20(Web%202D%20drawing%20context)/), com cache de medições por conjunto. Normaliza métricas de baseline UIKit e usa largura/caixa de fonte quando limites de tinta laterais não são fornecidos. Testes locais usam DejaVu Mono; não equivalem à medição de SFMono no iOS. A documentação também registra possível diferença entre medição UIKit e desenho SwiftUI; encaixe final no iPhone/iPad físico permanece pendente.

Atualize o mesmo projeto pelo [Git da branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), preservando Storage, Keychain e pareamento. Bridge, dados, charts, curva térmica, sete seleções e cliques da 0.3.17 permanecem. Não há CI Scripting configurado. O pacote `.scripting` foi validado localmente; upload de asset de release anteriormente bloqueado por HTTP 401 não foi repetido sem nova evidência de acesso.

## Atualização 0.3.18 — títulos com o mesmo estilo

Todos os sete títulos usam `SFMono-Heavy` com 38 unidades no motor de 1092 × 510, o estilo maior que já era usado em hoje nos dias comuns. A diferença anterior era de tamanho (26 nos demais), não de família/peso, e não era provocada pelo fundo preto. A regra agora independe de hoje, seleção, fundo e feriado.

Os dois cartões de extremidade mantêm o quadro, contorno e margens externas. Apenas seu espaço interno muda: espaçamento entre letras de −3,161 unidades, título ligeiramente abaixo e linhas de temperatura/contagem reposicionadas dentro do mesmo quadro. Os glifos continuam em 38, sem escala horizontal. O Canvas mede os avanços reais antes de posicionar cada letra. Domingo conserva a borda direita do título alinhada à borda direita da linha de temperaturas; sábado conserva as bordas esquerdas. Os dias úteis mantêm o alinhamento central aprovado. A largura do ícone é preservada e o vão interno se ajusta para temperaturas negativas mais longas.

Orientação de manutenção: usar um único tamanho de título, sem exceção por hoje/cor. Conferir as bordas de L1/L2 e os glifos, em vez de deduzir o alinhamento pelo centro do cartão. Não resolver recorte diminuindo a fonte nem ampliando o quadro. A solução mantém as famílias/pesos das três linhas e as cores anteriores.

Validação local: 40 cenas, incluindo hoje comum/sábado/domingo/feriado, mudanças de mês/ano, temperaturas curtas/negativas/ausentes; 280 cabeçalhos medidos e 1.960 transformações em sete tamanhos. Nenhuma cobertura de tinta do título foi perdida no raster local. Bordas das caixas de avanço de DOM/SAB coincidem com L2; as bordas de tinta individuais podem diferir por side bearings dos glifos (até 1,37 unidades na fonte substituta). Operações fora do cabeçalho, margens, contornos, curva térmica, agenda e geometria de toques idênticos à 0.3.17. Compilação/imports dos 20 módulos, suíte ativa, visual e pacote de 25 arquivos aprovados. [Relatório](../docs/header-typography-0.3.18.json); gerar comparação com `node tools/preview-header-typography.cjs`.

Atualize o mesmo projeto pelo [Git da branch scripting](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), mantendo Storage, Keychain e pareamento. Os cliques da 0.3.17 permanecem: charts abrem Calendário, horas/temperatura atualizam e sete cartões selecionam os dias. Não há CI Scripting configurado. A prévia usa DejaVu Mono como substituta local; SFMono, compilação/encaixe e toque no iPhone/iPad físico ainda exigem confirmação. O pacote `.scripting` foi validado localmente; o upload de assets de release anteriormente bloqueado por HTTP 401 não foi repetido sem nova evidência de acesso.

## Atualização 0.3.17 — áreas de toque

Charts de eventos/lembretes abrem diretamente o Calendário (`calshow://`). A atualização existente fica somente na legenda inferior de horas e na faixa de temperaturas/curva térmica; continua voltando para hoje e solicitando clima novo. Os sete cartões mantêm suas ações de seleção.

Causa: a 0.3.14 envolveu o GraphView inteiro no botão RefreshCalendar. Solução: restaurar o Link de fundo e acrescentar um botão invisível irmão para a faixa térmica, calculado pelo motor com os mesmos limites usados pelos rótulos e pela curva. A legenda mantém seu botão anterior. Não há botões dentro do Link nem intenções sobrepostas entre si. A arbitragem do Link de fundo com os botões acima dele ainda requer teste físico.

Validação local: compilação dos 20 módulos, suíte ativa, 14 cenas com/sem eventos, lembretes e clima, sete seleções, 98 árvores de UI em sete tamanhos médio/extragrande, 18.228 amostras de toque e 20 execuções repetidas das intenções. Operações de desenho e campos anteriores do modelo idênticos à 0.3.16; pacote de 25 arquivos validado por CRC, bytes e versão. Vinte arquivos permanecem iguais à distribuição anterior normalizando CRLF para LF. Relatório: [hit-areas-0.3.17.json](../docs/hit-areas-0.3.17.json).

Atualize o mesmo projeto pelo [vínculo Git existente](https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting), preservando Storage, Keychain e pareamento. O pacote `Calendar-Timeline-Scripting-0.3.17.scripting` foi gerado e validado localmente. Sua publicação como asset da pré-release foi bloqueada pelo GitHub uploads (`HTTP 401: Bad credentials`); a atualização pelo vínculo Git acima está publicada. A consulta posterior não encontrou release/tag 0.3.17 nem o rascunho transitório retornado pelo comando. Nenhum dado de agenda ou pareamento foi acessado ou alterado por estes testes. Abertura do Calendário, ausência de disparo duplo e repetição dos toques no WidgetKit real ainda dependem de teste no iPhone/iPad; os testes locais simulam o despacho pelo elemento superior e as APIs nativas. Reversão disponível na 0.3.16 sem apagar o projeto. Não há workflow de CI Scripting configurado nesta branch; o workflow Android permanece inalterado.

## Atualização 0.3.16

O canto inferior direito de domingo fica reto quando outro dia estiver selecionado. O arredondamento usa o raio existente somente quando domingo for selecionado, seguindo a mesma regra já aplicada ao sábado. Testes cobrem quarta-feira, sábado e domingo selecionados. Validação física pendente.

## Atualização 0.3.15

O canto inferior esquerdo do quadro de sábado permanece reto enquanto outro dia estiver selecionado. O arredondamento aparece somente com sábado selecionado, usando o ombro e raio existentes do quadro ativo. Domingo e demais elementos preservados. Testes com quarta-feira selecionada e sábado selecionado. Validação física pendente.

## Atualização 0.3.14

Corrige o canto inferior direito do domingo e o inferior esquerdo do sábado usando o raio comum, incluindo o ombro do domingo selecionado. Toques nos dias selecionam e redesenham com nova leitura local; legenda de horas e corpo/curva térmica atualizam e voltam para hoje. Nenhum toque do corpo abre o Calendário.

O antigo ×2 era o contador de sobreposições (um evento simultâneo além do próprio). Removido do texto dos charts; os dados de conflito da agenda continuam preservados.

Desempenho: os três widgets já usam Canvas nativo do Scripting. O Calendar mantém o adaptador necessário para reproduzir sua geometria. A máscara dos vizinhos agora é calculada uma vez por render, em vez de seis; a segmentação do desenho é memoizada por imagem/viewport; o toque de dia não espera a ponte e sua próxima execução local lê a agenda sem repetir essa espera. O refresh manual solicita clima novo no único render seguinte, evitando preparar um modelo descartável antes de renderizá-lo novamente. Clima válido continua reutilizado na navegação entre dias. Sincronizações regulares da ponte permanecem; tocar um dia não promete concluir comandos remotos nesse instante.

Testes: 12 cenários completos, navegação/semana/virada de ano, camadas Canvas, cantos, eventos sobrepostos, ponte e lembretes recorrentes, seleção, clima forçado, cache da máscara e segmentação. Fixture com clima e batching produziu máximo de 893 operações/17 camadas, sem medição física de latência. O orçamento de ponte e o iOS ainda podem influenciar atualizações. Compilação e toques no iPhone/iPad desta versão pendentes. Estrutura original de 25 arquivos, pareamento, Keychain e dados preservados. Reversão: scripting-v0.3.13-alpha.1.

## Atualização 0.3.13 — abertura imediata e painel independente

A tela do projeto aparece antes das consultas, com estado real de carregamento e erro, mantendo a ponte antes da nova leitura da agenda. Herda os alinhamentos e otimizações da 0.3.12. O novo teste de abertura exerce a entrada e comprova apresentação anterior à consulta; latência nativa ainda pendente.

O projeto Meu Painel vive em Sagittaryuz/scripting-home (privado). O Calendar fornece apenas um registro local limitado em Storage shared, com dia, contagens e até seis títulos/horários, sem notas, credenciais, localização ou motor compartilhado. Datas antigas/parciais de cache são preservadas. Nenhuma interface de homepage ou import do painel foi acrescentado ao pacote ativo.

Atualize este mesmo projeto; instale Meu Painel separadamente e selecione-o na aba Início. Os resumos são locais ao aparelho e acessíveis a outros scripts instalados no Scripting. As três fontes são independentes; recarregar o painel não comprova que o iOS executou os widgets.

## Atualização 0.3.12 — alinhamentos e preparação mais leve

Domingo alinha o título à borda direita da linha de temperaturas; sábado à esquerda. Mantém cores, curvas, fontes, centralização vertical, toques e dimensões.

Agenda e localização começam juntas; clima e feriados seguem em paralelo depois da localização. A ponte continua terminando antes da leitura local, preservando comandos, confirmação de gravações e vida útil da extensão. Abrir o app ou preparar um refresh consulta os dados sem construir o desenho descartável; a extensão renderiza normalmente. O encaixe compartilhado dos títulos é calculado uma vez por renderização. Cache do clima com data futura deixa de ser tratado como válido.

Validação: comparação completa das operações de desenho com 0.3.11, exceto os dois títulos solicitados; sete prévias Canvas, cenários de feriado e extragrande; regressões de ponte, recorrência, idempotência, offline e permissões. Teste proporcional de desempenho: 204 para 30 verificações de encaixe; I/O sintético equivalente de 156 para 99 ms, sem equivaler à velocidade nativa. Preparação sem desenho cria zero DrawContext. Ver tests/scripting-performance.cjs.

Revisão de arquitetura: preservados JavaScript/TypeScript e o adaptador nativo, sem novas dependências ou migração. O SDK do Scripting executa este formato; reescrever em Swift não seria uma otimização incremental deste projeto. Preservados rasterização em lotes, limites de rede, caches por fonte e controle de repetição da fila. O maior tempo variável restante é a ponte e as APIs nativas/rede, não uma linguagem diferente. tools/build-scripting.cjs é um gerador histórico de importação, não o comando de release da base recuperada; npm run build:scripting verifica as fontes distribuídas atuais.

Atualize o mesmo projeto pelo Git, preservando Storage, Keychain e pareamento. Reversão: scripting-v0.3.11-alpha.1. Compilação, renderização e latência desta versão no aparelho ainda exigem confirmação; os testes locais não as comprovam.

## Atualização 0.3.11 — toque invisível na legenda de horas

A legenda inferior de horas agora aciona RefreshCalendar sem desenhar ícone. A área usa coordenadas exportadas pelo próprio motor e a mesma transformação proporcional do desenho no iPad. Preserva o link calshow no restante da timeline e os sete botões de dia.

A intenção existente volta para hoje, sincroniza a ponte, tenta renovar clima/agenda e solicita Widget.reloadAll(), inclusive em falha. Testes locais de coordenadas e alinhamento em quatro tamanhos, 12 renderizações, intenção, cache e recuperação aprovados. Compilação/visual/toque físicos desta versão ainda não confirmados.

## Atualização 0.3.10 — recarga pelos outros widgets

Remove apenas o botão de refresh sobreposto ao Calendar. Codex 1.1.5 e Popular 0.2.4 usam Widget.reloadAll(), que solicita recarga de todas as timelines do Scripting. Calendar conserva seleção de dias, link ao Calendário, atualização periódica solicitada e sua intenção/atalho de atualização. A recarga externa respeita o dia selecionado e o cache/clima do Calendar; não equivale ao botão antigo que voltava para hoje e forçava clima novo. Testes de geometria, navegação, estrutura e intenção aprovados; simultaneidade no aparelho pendente.

## Atualização 0.3.9 — atualizar e voltar para hoje

O botão ↻ volta a seleção para o dia local atual antes de sincronizar e renovar agenda/clima. O retorno para hoje também é preservado se a consulta falhar; os caches continuam disponíveis. Não altera o comportamento dos botões de seleção de dia. Teste local cobre seleção antiga, ordem antes da rede e falha; toque nativo desta versão pendente.

## Atualização 0.3.8 — botão de atualização

Botão pequeno de seta circular no canto inferior direito, usando AppIntent em segundo plano, sem solicitar abertura do app. O botão consulta a agenda/lembretes nativos, sincroniza a ponte dentro do orçamento e tenta renovar o clima sem impor o cache rápido de 15 minutos. A seleção do dia é preservada e o cache continua disponível em falhas.

Os widgets solicitam atualização após 1 minuto por padrão. O campo Parâmetro não altera a frequência. Codex/Popular permitem selecionar 1, 5 ou 15 minutos nas preferências do projeto. O iOS decide quando executar; a solicitação de 1 minuto não garante execução nesse intervalo. O botão pede dados atuais disponíveis e recarrega mesmo em falhas, preservando caches. Não altera o código instalado.

Testes locais de intenções, consulta forçada, sucesso/falha e geometria aprovados. Toque, renderização e execução nativa desta versão no iPhone/iPad ainda precisam de confirmação. Atualize o mesmo projeto pelo Git, preservando dados, permissões e pareamento.

## Atual: 0.3.7 — cores, curva do sábado e linhas centralizadas

Sábado mantém fundo azul, domingo vermelho e feriado amarelo, inclusive quando é hoje. Feriados têm prioridade sobre a cor do fim de semana. Quadro selecionado, timeline e preenchimento das curvas usam a mesma cor; os tons existentes foram preservados.

O sábado selecionado agora tem a curva inferior esquerda com o mesmo perfil de superelipse dos dias úteis. O recorte do quadro de sexta usa o offset do próprio contorno, incluindo metade do traço e o vão entre quadros. O canto externo direito permanece no contorno do widget. As três linhas de cada quadro foram centralizadas verticalmente como um conjunto, preservando o alinhamento horizontal.

Validação local: sete composições com verificação de geometria, pixels do preenchimento, afastamento do vizinho e centro das três linhas; quatro cenários adicionais para sábado/domingo/feriado em hoje e feriado no sábado; regressões do pacote e formato extragrande. São simulações Canvas e APIs simuladas; visual/compilação no iPad e iPhone não foram confirmados nesta versão. Atualize o mesmo projeto pelo Git, preservando dados e pareamento. Reversão disponível na tag scripting-v0.3.6-alpha.1.

## Histórico: 0.3.6 — extragrande horizontal do iPad

O widget agora aceita systemMedium e systemExtraLarge. No iPad, adicione o widget de usuário do Scripting no tamanho extragrande horizontal e selecione o mesmo projeto Calendar Timeline Scripting. A disponibilidade desse tamanho depende do app/iPadOS; o script não instala uma nova extensão nativa. Usa Widget.displaySize, com desenho proporcional centralizado e sete áreas de toque alinhadas. O formato médio mantém sua geometria anterior. Os 25 arquivos da base de recuperação são preservados, sem reativar as extensões Pro.

Testes locais: entrada real para médio/extragrande, ajuste a quatro dimensões horizontais, limites e datas dos sete toques, regressões do motor e comparação com a base. Ainda falta validação física em iPad. Versão do código e atualização dos dados são coisas separadas; a frequência de execução continua sob controle do iPadOS.

Referências oficiais: https://developer.apple.com/documentation/widgetkit/widgetfamily/systemextralarge e https://scriptingapp.github.io/guide/Widget/Widget%20API .

## Histórico: 0.3.5 — retorno à estrutura anterior

O pacote ativo voltou aos 25 arquivos da versão 0.2.15, commit 565bba1. Dezoito arquivos são idênticos byte a byte ao original, incluindo motor, desenho, modelo, adaptador e seleção. Foram retiradas do diretório distribuído as telas Pro, extensões novas e entradas geradas da 0.3.4. Fontes e histórico foram preservados em scripting/experimental-pro, scripting/entrypoints e na tag scripting-v0.3.4-alpha.1.

As únicas diferenças da base são a identificação 0.3.5, a solicitação de atualização em 1 minuto, o link direto ao Calendário, a prioridade da fila antes da captura, a permissão para concluir lembretes recorrentes e textos da tela. A ponte termina antes de Widget.present, como já ocorria na 0.2.15. O pareamento e seus nomes de armazenamento/Keychain não mudaram.

Atualize o mesmo projeto pelo vínculo Git. O pacote distribuído deve conter 25 arquivos; uma atualização parcial que conserve extensões antigas pode não representar este pacote. Não apague o projeto nem o armazenamento. Os testes locais foram aprovados; a compilação e o widget no iPhone ainda precisam ser confirmados. As seções seguintes são histórico e não descrevem as funções Pro disponíveis nesta recuperação.

## 0.3.4 — pacote de recuperação

Atualize o projeto existente pelo mesmo vínculo Git, preservando armazenamento e pareamento. As entradas index.tsx, widget.tsx e extensões são autocontidas: cada uma inclui sua versão e dependências do projeto. Não dependem de módulos internos antigos no cache para executar. O código-fonte editável das entradas está em scripting/entrypoints; npm run build:scripting gera os arquivos distribuídos.

Se a tela principal não abrir, selecione **diagnose.tsx** no seletor de arquivos e execute esse arquivo. Ele não importa nenhum módulo do Calendar. Exibe arquivos ausentes/divergentes, versão do pacote e APIs indisponíveis, usando apenas o código local. Não lê agenda, credenciais ou pareamento. O build-manifest.json registra os hashes esperados.

A recuperação elimina dependências de módulos internos na construção das entradas e usa um único import de namespace do SDK. Acrescenta alerta independente caso falhe a inicialização ou a própria tela de diagnóstico. A mensagem genérica do iPhone não revelou a causa exata; compilação nativa, renderização e execução da fila ainda exigem verificação no aparelho. Os testes locais não equivalem a essa confirmação.

## 0.3.0 — Scripting Pro e acesso direto

Inclui as correções da 0.2.15. Agenda detalhada, conflitos/intervalos, criação por
frase com revisão e releitura, assistente, Central de Controle, painel Início e
preferências exportáveis. Corpo abre Calendário diretamente; dias não esperam a
ponte. Solicita atualização em 1 minuto. [Ativação, testes e limites](PRO.md).
Atualize o mesmo projeto pelo Git; preserve o pareamento. iPhone ainda não validado.

## 0.2.13 — status e Último evento lido pela captura da agenda real

A linha de leitura usa o registro da agenda aceito pelo servidor, com data da captura, e deixa de exibir o cache antigo do piloto. Leitura confirmada e execução de comandos são estados separados: uma consulta bem-sucedida não aparece como deferred só porque a revisão do teste divergiu. A tela informa quando comandos não foram consultados; não simula confirmação de gravações. Mensagem automática duplicada removida. Versão do cliente e versão da tela usam a mesma constante.

Atualize o mesmo projeto e abra-o, preservando o pareamento. O serviço privado 0.2.3 devolve o recibo canônico dos registros vinculados, sem liberar edição dos itens reais. Os testes reproduzem EDITADO com data de modificação inalterada e uma leitura antiga concorrente. Visual final no iPhone ainda requer conferência após atualizar. A conversão de dia inteiro agora produz fim exclusivo também no próprio cliente.

## 0.2.12 — consulta real do iPhone e leitura por marcador

Atualize o mesmo projeto no Scripting e abra-o. Sem refazer o pareamento, sem Atalhos e sem Google Agenda. A ponte privada compartilha a semana atual e próxima (segunda a segunda, fim exclusivo), em modo de consulta: títulos, calendários/listas, datas, horários e conclusão dos lembretes disponíveis ao Scripting. Notas, convidados, locais e URLs não são enviados. Lembretes sem data e futuras ocorrências ainda não concretizadas pela API ficam fora.

O teste passa a ser localizado pelo marcador exclusivo em todos os calendários na janela de busca, com comparação de versões e religação segura quando o identificador muda. Não há título forçado para EDITADO. A versão real do iPhone precisa ser confirmada após a atualização; os testes locais simulam APIs nativas.

O serviço privado 0.2.0 adiciona `bridge_list_agenda`, com paginação e indicação de cobertura, erro, truncamento e idade da captura. `bridge_get_status` inclui a primeira página da próxima semana. Escritas continuam exclusivas dos dois testes. O desenho do widget é preservado. Consulte [BRIDGE.md](BRIDGE.md) para arquitetura, campos e limites atuais. As seções abaixo registram versões anteriores.

## 0.2.10 — centralização dos quadros e destaque de hoje menor

As três linhas são centralizadas horizontalmente em todos os quadros, incluindo domingo e sábado. A primeira linha e as temperaturas usam alinhamento nativo ao centro dos seus retângulos, sem depender de estimativas para posicionar o texto. O conjunto permanece na posição inferior adotada na 0.2.9. O limite superior da fonte de hoje passa de 42 para 36 unidades de referência (na prévia: 41 para 38 unidades do desenho), mantendo sua hierarquia.

A tela agora identifica a origem da última sincronização automática: abertura do projeto, toque na timeline, seleção de dia ou execução do widget. O servidor atual informa o último contato, mas não armazena essa origem. Portanto, um contato após usar também o botão manual não comprova isoladamente a atualização periódica em segundo plano.

Verificação real em 23/10/2026: a API da ponte recebeu o título do evento com EDITADO e o lembrete concluído; último contato observado às 10:58:37 de São Paulo. O usuário informou ter usado também o botão manual. A leitura do título editado está confirmada; a execução periódica sem interação ainda precisa ser observada separadamente.

Validação local desta versão: sete composições Canvas, centralização das três linhas, tamanho menor de hoje, limites da moldura, contrato do widget e regressão da leitura/execução automática simulada. Tipografia final depende da renderização no iPhone.

## 0.2.9 — cabeçalhos maiores e mais abaixo

A primeira linha dos sete quadros ganha destaque (na prévia: 28 em vez de 21 unidades); hoje pode crescer ainda mais até os limites do próprio quadro. Os demais dias usam o mesmo tamanho, inclusive sábado e domingo. A segunda linha passa de 19 para 22 unidades e a terceira de 16 para 17 na referência local. O grupo fica ancorado perto da base do quadro, com espaçamentos compactos: temperaturas e contagens permanecem alinhadas nos sete dias. Mantém o ícone entre máxima/mínima e os alinhamentos especiais dos fins de semana. O encaixe considera a moldura externa e impede o aumento quando não cabe.

Prévia Canvas local aproximada, com verificação de hierarquia, posição inferior, alinhamentos, ícones e recortes. Fontes e encaixe final precisam de conferência no iPhone.

## 0.2.8 — atualização pelo toque e ponte automática sem Atalhos

- O corpo do widget executa uma nova instância do mesmo projeto (`scripting://run_single/Calendar%20Timeline%20Scripting?refresh=1`), tenta sincronizar os dois itens do piloto, prepara os dados locais, solicita o redesenho e abre `calshow://`. Há uma passagem pelo Scripting. Falha da ponte não bloqueia a tentativa de atualização local nem o destino Calendário.
- A ponte também roda automaticamente ao abrir o projeto, ao selecionar um dia e quando o iOS executa o widget. As sete áreas de dia e o desenho foram preservados. Não é necessário configurar o app Atalhos.
- Uma rodada automática exige o pareamento e o consentimento já guardados neste projeto. O escopo continua sendo somente os dois itens sintéticos `[CT TESTE]`. O widget não abre diálogos de autorização.
- Rodadas do widget têm orçamento de rede de 4,5 segundos; toque no corpo usa 6,5 segundos e abertura do app usa 8 segundos. Chamadas nativas podem acrescentar duração. Execuções automáticas sem toque são espaçadas em pelo menos um minuto; não há loop de recarga. A solicitação periódica do widget continua a partir de 15 minutos, sujeita ao iOS. Isso não garante execução contínua ou imediata com tela bloqueada.
- A leitura do evento passou a consultar novamente seu calendário por um intervalo limitado de 30 dias, conferindo o identificador e o marcador da prova. Não reenvia a cópia de `get(id)` como atual se a nova consulta falhar. Eventos pessoais encontrados localmente não são enviados. Um título EDITADO só é confirmado quando for recebido do aparelho; não é preenchido pelo código.
- Sem comandos, uma única requisição transmite o snapshot e consulta a fila. Quando há gravações, diário, caixa de saída, reserva e releitura continuam ativos. Pendentes não são apresentados como aplicados.
- A tela do projeto mostra o último título de evento realmente lido, o estado do lembrete e o resultado automático; o conteúdo pode ser rolado.

Validação local: callbacks do widget, degradação offline, limite de rede, consentimento, espaçamento de tentativas, snapshot contendo EDITADO com `get(id)` antigo, lembrete concluído, exclusão de registros pessoais do envio, recusa de vínculo ambíguo/alterado, contrato do widget e 12 renderizações do motor. Teste com o cliente atualizado + serviço real em SQLite local confirmou criação, leitura, edição manual, conclusão/reabertura, recuperação de ACK perdido e conflito, com APIs nativas simuladas. Toque, permissões de extensão, leitura no iPhone e frequência em segundo plano ainda dependem do aparelho.

Rollback: instalar a release 0.2.7 preservando o armazenamento/Keychain do mesmo projeto. Não refaça o pareamento para atualizar código.

## 0.2.7 — retorno visível do botão da ponte

Corrige o uso de Dialog conforme o exemplo oficial (global nativo). O botão usa callback assíncrono com andamento/erro/resultado na própria tela, sem abrir uma apresentação de resultado sobre a página atual. Toques repetidos são bloqueados enquanto há uma execução. O erro também fica visível se o diálogo falhar. Testes executam os callbacks reais com adaptadores simulados; não comprovam UI/rede no iPhone. O estado do servidor ainda não tinha contato confirmado na publicação desta versão. Pareamento e fila existentes foram preservados.

## 0.2.6 — ponte incluída no widget

Atualize o projeto existente pelo Git no Scripting. Na tela do aplicativo, toque em **Ponte com ChatGPT** para parear e executar a prova. Não é necessário outro projeto. Veja [BRIDGE.md](BRIDGE.md). O pareamento inicial ainda é necessário. O desenho do widget foi preservado e não aguarda a rede da ponte.

# Calendar Timeline para Scripting — teste 0.2.5

Versão experimental separada do Scriptable. O motor vem do arquivo Git `Calendar Timeline`, versão 2026.10.11.6. Os arquivos originais e o carregador não são alterados.

## Comportamento implementado

- Widget médio (4×2), com a geometria original de 1092×510.
- Os dias desenhados no cabeçalho recebem áreas de toque nas mesmas coordenadas. Um App Intent grava somente a seleção local e solicita a atualização do próprio widget.
- Sete cartões fixos de domingo a sábado, recuperados do commit `3bcb13b` (geometria e três linhas). A semana se ancora na data real; a seleção destaca um dos sete dias sem transladar o cabeçalho.
- Qualquer dia, inclusive hoje, mostra de 00h até a próxima meia-noite local. A régua não acompanha o relógio. Estados de evento em andamento/atraso continuam usando o instante real, sem simular que o dia consultado é hoje.
- A seleção expira na virada do dia e retorna a hoje na próxima execução. Datas fora da semana exibida são rejeitadas.
- Sem guias/legendas de contagem regressiva dos eventos e sem cápsula de contagem até o fim do dia. A contagem de chuva do motor original permanece.
- Sem botão Atualizar. Solicitação automática a partir de 15 minutos, sujeita ao iOS. A navegação reutiliza o clima por até 15 minutos, preservando os timestamps das amostras; não atualiza o código.
- Calendário e Lembretes são apenas lidos. Eventos/lembretes não são criados, editados ou apagados.
- Cache privado por projeto. Permissões e credenciais do Scriptable não são transferidas para o Scripting.

## Instalação e teste no aparelho

**0.2.5 — tipografia uniforme e encaixe dos fundos:** os sete títulos usam um único tamanho de fonte, calculado em conjunto para caber também nas extremidades do contorno externo. Mantém as temperaturas e contagens centralizadas e os alinhamentos especiais da primeira linha no domingo/sábado. O ajuste comum pode reduzir a fonte em relação aos títulos maiores da versão anterior; nenhum fim de semana recebe uma redução individual.

Os seis cartões não selecionados agora têm máscara independente, com furo correspondente ao contorno selecionado expandido pela metade do traço mais o espaçamento padrão dos cartões (1,2287 unidades). O deslocamento segue as normais da polilinha da superelipse real, em vez de reduzir raios de círculos. Isso preserva as cores e remove os preenchimentos perpendiculares que encobriam as curvas do fundo selecionado. O mesmo recorte se aplica à borda, aos textos e ícones dos cartões; a máscara externa do widget permanece. Testes locais cobrem sete seleções, igualdade de fonte, os dois lados das junções, afastamento da máscara, cores, recorte e regressão da agenda. A carga sintética com clima manteve 893 operações, passando de 10 para 17 camadas Canvas; memória e desempenho nativos precisam de conferência no iPhone.

**0.2.4 — ícone do clima, contagens maiores e eventos no dia correto:** restaura a condição climática representativa de cada dia entre a máxima e a mínima, usando os desenhos originais e somente quando há previsão disponível. A terceira linha passa de 10 para até 15 unidades lógicas, limitada à largura do cartão. Preserva os alinhamentos de domingo/sábado e o recorte externo.

Corrige também a extensão indevida de eventos de hoje ao navegar: a consulta de hoje se refere ao dia real, mas a compatibilidade de término usava o fim do dia selecionado. Ao selecionar sexta no dia 22, eventos de quinta eram estendidos até sábado. Agora essa regra usa a meia-noite seguinte ao dia real. Regressão pelo carregamento completo verifica dois eventos de quinta ausentes na sexta, evento próprio de sexta, eventos de vários dias e eventos com horário atravessando a meia-noite. A prévia local confirma os sete ícones entre temperaturas e a terceira linha maior. O resultado nativo desta versão ainda requer conferência no iPhone.

**0.2.3 — hierarquia do cabeçalho e corte de excessos:** remove os dois caminhos que desenhavam o círculo inferior com o dia da semana, sem substituto. A primeira linha agora mostra dia e número da data em fonte maior; a segunda contém máxima (vermelha) e mínima (azul), centralizadas; a terceira mostra `E: X | L: Y` em fonte pequena, centralizada. Domingo alinha a borda direita da primeira linha com a segunda, e sábado a borda esquerda. O tamanho da primeira linha se adapta nas extremidades para respeitar o contorno. O mês sai da primeira linha para dar espaço ao destaque solicitado.

O gráfico completo tem uma máscara nativa Canvas pelo contorno externo, que corta os prolongamentos das imagens/caminhos e textos aninhados; ela não altera as áreas de toque. Os textos do cabeçalho também têm recorte nas áreas de seus cartões. O teste local confirma transparência em amostras fora do contorno e verifica alinhamentos, três linhas, destaque tipográfico, contagem menor e remoção do círculo. O contrato da UI verifica o Canvas usado na máscara. A máscara é documentada no Scripting (`mask: VirtualNode`), mas a execução final, fontes e recorte nativo da 0.2.3 ainda precisam de teste no aparelho.

**0.2.2 — correção da interpretação da curva e novos toques:** a curva pedida é a junção externa entre o cartão selecionado e a timeline, não um arredondamento independente do fundo de cada cartão. A moldura branca agora é um único caminho fechado que envolve o cartão e todo o painel, com junções curvas simétricas à esquerda/direita em dias úteis. Sábado/domingo preservam a exceção de junções retas. Os demais cartões voltam à geometria inferior anterior. O blur foi retirado de todos os dias por pedido do usuário. Permanecem fundos, cores de origem dos charts/linhas, posição fixa dos sete dias e marcador verde em hoje.

O desenho de fundo usa um `Link` com `calshow://` (o mesmo destino do original) para abrir o Calendário da Apple. Os sete botões de dia ficam acima do link e mantêm seus App Intents de seleção. O código não promete abrir uma data específica no Calendário. Foram verificados localmente a árvore de UI (um link de fundo + sete intents independentes), os dois arcos de junção na trajetória da moldura, os limites do canvas e ausência de blur. A abertura real do aplicativo e a disputa de toques entre Link/Buttons ainda precisam de reteste no iPhone. As prévias Canvas locais continuam aproximadas.

**0.2.1 — revisão visual:** todo o painel da timeline recebe blur nativo quando a data escolhida não é hoje; os sete cartões permanecem legíveis e interativos. Hoje usa preto, outros dias úteis usam o cinza `#3B3C3E`; fins de semana e feriados não atuais preservam suas cores especiais. Charts mantêm sua cor de origem mesmo durante eventos em andamento, sem preenchimento branco por estado. As cores rgba são normalizadas antes de entrar no motor; cores antigas com prefixo `#rgba(...)` também são recuperadas. As linhas de início seguem a cor do evento/lembrete. O marcador verde indica a hora real somente em hoje, na última execução; ele não desloca a régua nem garante atualização contínua entre execuções do iOS.

Os cartões úteis têm os dois cantos inferiores curvos; sábado/domingo têm junções inferiores retas. O bloco de três linhas é centralizado em cada cartão e sobe em relação à antiga compensação para o contorno móvel. O deslocamento/compressão horizontal `shiftWidgetImage` do original foi desabilitado nesta edição: desenho e áreas de toque agora usam diretamente o mesmo canvas final. A moldura externa é um contorno único, com traço dentro de `[0,1092] × [0,510]` e margem lógica de 4 unidades. O recorte físico do iOS pode variar com aparelho, escala e versão; não foi calibrado em um dispositivo nesta revisão.

`tests/scripting-visual.cjs` gera prévias locais aproximadas por Canvas para hoje, outro dia útil e sábado. Verifica blur integral, fundos, cores das linhas, marcador atual, centralização vertical das três linhas e pontos da moldura dentro do canvas. Essas imagens usam fontes/renderizador locais, não são capturas do Scripting nem comprovação de fidelidade no iPhone.

**0.2.0:** atualização no mesmo vínculo remoto, com semana fixa e seleção por App Intent. A 0.1.4 foi confirmada pelo usuário na Tela de Início. A 0.2.0 passou nos testes locais: sete áreas de toque fixas em todos os dias da semana e em dois horários reais, janela diária completa, ausência das contagens removidas e motor com/sem clima. O comportamento nativo dos toques e o visual da 0.2.0 ainda precisam de reteste. A cor `rgba(255, 0, 0, 1.00)` registrada no aparelho agora é convertida para hexadecimal e alpha; o teste reproduz esse valor. Os arquivos originais do Scriptable ficam preservados.

**Proteção 0.1.4:** a captura do iPhone confirmou `Cor raster inválida` no brilho solar na 0.1.3. A causa numérica exata não foi reproduzida nos testes locais ampliados: 24 cenários, incluindo 15h18, clima vazio e clima sintético com sol/chuva. Cores/alpha inválidos agora são omitidos do bitmap, com contagem e primeiro valor em `raster-warnings`, exibidos no app. Isso evita abortar a agenda por uma pintura inválida; se houver avisos, parte do visual pode faltar. Não equivale a confirmar a causa nem a fidelidade visual. Nenhum dado de agenda entra nesse registro. Com clima sintético, o máximo local foi 1.502 operações e 80 camadas, contra 498 operações nos cenários sem clima. Consumo de memória, tempo e execução na Tela de Início continuam sem medição no aparelho.

**Correção 0.1.3:** o diagnóstico no iPhone confirmou `undefined is not an object (evaluating 'scripting_1.Data.fromUint8Array')` durante a preparação do desenho na 0.1.2. O adaptador importava utilitários nativos pelo módulo de UI, mas esses utilitários são usados como globais nos exemplos oficiais. Foram removidas essas importações do adaptador e a importação de `UIImage` do componente de desenho. O teste agora separa os globais do módulo de UI e exercita a conversão PNG no adaptador, para não mascarar novamente esse erro. A execução nativa após a correção ainda depende de reteste no iPhone.

**Importação remota:** use `https://github.com/Sagittaryuz/Calendar-Timeline/tree/scripting/scripting/scripts/Calendar%20Timeline%20Scripting`. A branch `scripting` é o canal de distribuição. A versão 0.1.2 substitui o aviso genérico de permissões pelo erro e pela etapa de preparação, somente no aparelho. As capturas anteriores confirmaram que Calendários, Lembretes e Localização estavam habilitados; não confirmaram a causa da falha. A correção funcional depende do erro real retornado nesta versão. Importe/atualize pelo vínculo remoto e confira a versão antes de testar; não há confirmação de atualização automática no aparelho.

Instale o Scripting pela App Store. Há duas opções:

1. **Arquivo de teste:** importe o ZIP da pré-release Git `scripting-v0.2.5-alpha.1` no Scripting, substituindo os arquivos do projeto experimental anterior. O ZIP contém a pasta `Calendar Timeline Scripting` com `script.json`, `index.tsx` e os módulos. Se a importação não aceitar a pasta interna, extraia o ZIP e importe essa pasta pelo app Arquivos. Confira se o projeto executado informa a versão 0.2.5.
2. **Servidor de desenvolvimento:** no computador, dentro de `scripting/`, execute `npx --yes scripting-cli@1.5.0 start --editor=none --port=4317 --no-auto-open`. Conecte o Scripting ao IP do computador exibido no terminal; ambos precisam estar na mesma rede. Selecione o projeto `Calendar Timeline Scripting` que aparece na lista de projetos do servidor. O CLI usa `scripts/` e recebe os tipos `.d.ts` da versão conectada.

Execute o projeto uma vez no aplicativo e conceda as permissões nativas de Calendário, Lembretes e Localização. Adicione um widget médio do Scripting à Tela de Início e escolha `Calendar Timeline Scripting`. Confira os toques no widget real, pois a prévia não comprova o comportamento do WidgetKit.

Para atualizar o código, use nova pré-release rastreável do Git ou os arquivos sincronizados deste checkout. Não há `eval` nem download de código durante a execução do widget. Para voltar atrás, selecione novamente o widget Scriptable existente; a instalação dele fica preservada.

## Arquitetura

- `tools/build-scripting.cjs`: deriva o módulo do motor e os textos diagonais a partir do original versionado; inclui seu SHA-256 no arquivo gerado.
- `original-engine.js`: seleção, prioridades, cálculos meteorológicos e geometrias originais. Não editar à mão.
- `drawing.js` e `graph-view.tsx`: traduzem DrawContext/Path para Canvas e camadas recortadas do Scripting, mantendo ordem de desenho.
- `rect-raster.js`: agrupa sequências longas de pequenos retângulos em bitmaps PNG locais, na resolução lógica original. Reduz o tráfego de comandos entre JavaScript e as camadas nativas; textos, caminhos e áreas de toque continuam separados.
- `host.ts`: adapta APIs de calendário, lembretes, localização, rede, formatação e cache privado.
- `selection.ts` e `app_intents.tsx`: validam a data e persistem a seleção dentro da semana exibida; cada toque solicita a execução do widget, que relê agenda e lembretes.
- `widget.tsx`: entrada WidgetKit; `index.tsx`: inicialização de permissões e informações de instalação.

## Privacidade e destinos

Nenhum título, nota ou conteúdo do calendário/lembretes é enviado a servidores. O clima consulta Open-Meteo e MET Norway com coordenadas. Feriados podem consultar IBGE/BrasilAPI e os arquivos públicos do projeto joaopbini/feriados-brasil no GitHub; geocodificação usa a API nativa. As credenciais opcionais de Foreca/Rainbow do Scriptable não estão disponíveis neste app e não são exportadas ou incluídas no pacote. O adaptador restringe a rede a uma lista de hosts HTTPS. O pacote contém somente código, sem snapshots de dados pessoais.

## Correção de desempenho 0.1.1

O usuário confirmou que a versão anterior apareceu na prévia do aplicativo, com demora, mas permaneceu como placeholder na Tela de Início. Sem logs do aparelho, não foi possível determinar se a extensão foi encerrada por tempo, memória ou outro erro.

A inspeção confirmou um gargalo da adaptação: gradientes e restauração do fundo geravam dezenas de milhares de comandos nativos de retângulos. Nos mesmos dez cenários sintéticos, o máximo caiu de 77.388 para 498 operações após agrupar essas sequências em imagens. A ordem de desenho foi preservada e o PNG foi decodificado independentemente em testes. Isso não mede memória nem velocidade no iPhone; continuam existindo até 80 camadas nos cenários testados.

As consultas agora têm limites de espera: no widget, até 5 segundos por consulta de agenda, 2 segundos para obter localização e até 3 segundos por requisição de rede, respeitando uma janela de rede de 6 segundos desde a criação do adaptador. Essas etapas podem se sobrepor ou ocorrer em sequência; não representam um prazo total de renderização. Uma consulta nativa que excede o limite pode continuar internamente. Os caches existentes são reaproveitados quando disponíveis.

O aplicativo mostra o tempo de preparação do modelo e a versão instalada. O armazenamento local mantém fase/tempo de preparação e eventual erro da entrada do widget; a fase `present-requested` confirma apenas a chamada de apresentação, sem provar que o iOS exibiu o widget. Não há botão Atualizar nem envio desses diagnósticos a servidores.

## Validação e limites conhecidos

Passaram as verificações locais de sintaxe TS/TSX, seleção/expiração de data, rejeição de entradas inválidas, mapeamento das APIs nativas por mocks, permissão negada, cache e lista de destinos. O motor completo foi executado com dados sintéticos em dez cenários de dias, fim de semana e virada de ano; as operações Canvas foram percorridas e verificadas. As suítes existentes de movimento do cabeçalho e prioridade da agenda também passaram.

**Confirmado pelo usuário na versão anterior:** a timeline apareceu na prévia dentro do Scripting, mas não na Tela de Início. **Ainda não confirmado na 0.1.1:** substituição dos arquivos no iPhone, tipos da versão instalada do Scripting, Canvas/efeitos no WidgetKit real, acesso às fontes, tempo de resposta, memória e fidelidade visual 1:1. Os testes locais usam mocks das APIs nativas.

Diferenças que exigem conferência visual antes de aprovar a migração:

- O desfoque original reduz/amplia um bitmap; o adaptador usa desfoque gaussiano nativo numa camada isolada. Não são algoritmos pixel a pixel equivalentes.
- Fontes e suas métricas são resolvidas pelo Canvas nativo. Nomes/fallbacks e alinhamento podem diferir do Scriptable.
- O Canvas do Scripting documenta `strokeText` como preenchimento, sem contorno real. Os textos diagonais usam a tipografia/cálculos do original, mas seus contornos precisam ser comparados.
- A memória e a profundidade das camadas devem ser medidas no iPhone. Não há promessa de atualização instantânea.
- A composição dos retângulos usa cobertura fracionária por pixel; a suavização de bordas precisa ser comparada com o rasterizador do Scriptable no aparelho.

Esta pré-release é um candidato de teste, não uma reprodução fiel homologada. A migração não está concluída até passar pela Tela de Início no aparelho.

## Reproduzir verificações locais

```powershell
node tools/build-scripting.cjs
node tests/scripting-engine.cjs
$env:RASTER_BATCH='1'
node tests/scripting-engine.cjs
Remove-Item Env:RASTER_BATCH
node tests/scripting-raster.cjs
# TYPESCRIPT_PATH pode apontar à instalação de TypeScript já disponível no computador.
node tests/scripting-contract.cjs
node tests/header-shared-motion.cjs
node tests/agenda-priority.cjs
```

Documentação consultada: https://scriptingapp.github.io/llms.txt — Canvas, UIImage, CalendarEvent, Reminder, Location, DateFormatter, Storage, Keychain, fetch, Button, Widget, AppIntent, Script, ZStack, position, clipped e blur. Skill oficial de desenvolvimento: https://github.com/ScriptingApp/scripting-app-development.


## 0.2.14 — escrita pessoal pela ponte

A mesma ponte privada agora oferece bridge_list_calendars, bridge_get_item e bridge_queue_change para criação/edição de eventos e lembretes reais e conclusão/reabertura de lembretes. Atualize este projeto pelo Git e abra-o para anunciar os destinos de escrita. Não refaça o pareamento. A fila pessoal funciona independentemente dos checkpoints dos dois testes antigos. Nenhuma escrita pessoal é feita apenas por instalar ou abrir: é necessário um comando solicitado pelo proprietário no ChatGPT.

A confirmação continua exigindo gravação e releitura no iPhone. A escrita é suspensa em conflito, permissão insuficiente, recorrência ou participantes. Notas/alarmes existentes são preservados; um marcador em novos itens permite recuperação de criação interrompida. Não há exclusão remota. Consulta/descoberta continua na semana atual e próxima; lembretes sem data não aparecem na consulta semanal. Vencimentos de lembretes têm precisão de minuto; dias inteiros usam fim exclusivo. Sem garantia de execução contínua ou imediata com iPhone bloqueado. Um resultado pendente não significa gravação.

Validação local cobre o protocolo, transporte e banco SQLite com APIs nativas simuladas. A primeira escrita real da 0.2.14 depende de atualizar e executar no aparelho. O widget, sua geometria e os arquivos Scriptable originais foram preservados. Rollback: release anterior 0.2.13, mantendo o armazenamento e o pareamento; ela não processa a fila pessoal. Código vem do Git; o Drive armazena somente backup privado sem credenciais ou agenda pessoal.


## 0.2.15 — registro local de tentativas da ponte

Cada rodada efetivamente iniciada guarda horário, origem, versão e resultado em um histórico local limitado a 12 entradas. A última falha/adiamento fica em registro separado e não é apagada pelo sucesso de uma rodada posterior. Na abertura normal do projeto, a tela captura esse registro antes da sincronização automática e exibe “Registro local anterior”, inclusive se o desenho posterior falhar. Tentativas puladas por ausência de pareamento ou limitação de frequência não são apresentadas como falha de rede.

O registro distingue falha de conexão, limite de espera/tempo da rodada, recusa HTTP, resposta inválida e causa não identificada. Falha de conexão não comprova ausência de internet: o serviço também pode estar indisponível. Uma entrada iniciada sem resultado é apresentada como possivelmente interrompida, sem alegar falha nem gravação. Falhas da captura da agenda continuam registradas quando o restante da rodada consegue prosseguir. O histórico não é enviado ao servidor.

São guardados somente campos permitidos, sem mensagens nativas brutas, títulos, conteúdo de comandos, identificadores de itens, tokens ou credenciais. Nenhuma permissão ou novo pareamento é necessário. O toque no widget continua silencioso e abre calshow://; os resultados anteriores aparecem ao abrir diretamente o projeto, não pelo toque no widget. O motor e a geometria do widget permanecem intactos.

Testes: scripting-bridge-attempts.cjs usa o cliente real com APIs nativas/rede simuladas para reproduzir falha -> persistência -> abertura seguinte -> sucesso sem apagar o registro, erros HTTP/formato/captura parcial, limite de histórico, interrupção e preservação da abertura do Calendário. Também passaram os testes automáticos, UI, recibo canônico, integração e contrato. A apresentação e persistência final no Scripting instalado exigem reteste após atualizar. Rollback: release 0.2.14, preservando armazenamento, pareamento e filas. Esta mudança não altera o serviço privado nem escreve na agenda durante a implantação.


## Scripting 0.3.3 / ponte 0.4.0 — campos detalhados

Notas em eventos e lembretes: substituir, acrescentar ao fim/início ou limpar explicitamente. Eventos: localização textual, link HTTP/HTTPS e coordenadas. Lembretes: prioridade 0 a 9. Ambos: substituir/remover alertas absolutos, relativos (segundos) ou por entrada/saída de uma região. Campos omitidos são preservados. Localização de lembretes é configurada no alerta; não há campo textual nativo documentado. Não há geocodificação automática.

A captura semanal continua sem notas, endereços ou alarmes. bridge_request_details solicita leitura pontual sem salvar o item; após execução no iPhone, bridge_get_item(includeDetails=true) retorna os detalhes e sua revisão por até 30 minutos. Edições desses campos exigem expectedDetailsRevision além da revisão principal. Mudança somente nas notas também bloqueia edição conflitante. Marcadores internos de recuperação são preservados e não aparecem nas notas compartilhadas. Clientes antigos não executam comandos detalhados (protocolo 2 necessário).

Atualize o mesmo projeto no Scripting para 0.3.1; mantenha pareamento/armazenamento. O painel Pro e a abertura direta do Calendário foram preservados. Configuração de alerta confirmada por releitura não comprova entrega da notificação; localização requer permissão e teste físico. Sem execução contínua garantida com iPhone bloqueado. Séries, participantes e exclusão permanecem fora das escritas.

Validação: SQLite real com APIs Scripting simuladas, notas Unicode/multilinha, acrescentar/limpar, localização/link/coordenadas, prioridade, alertas, conflito só nas notas, recuperação após ACK perdido, isolamento de clientes antigos e privacidade da captura semanal. Nenhum item real foi alterado durante a implantação. Falta validar novos campos e disparo dos alertas no iPhone.

## 2026-11-14 — Scripting 0.3.46: aro lunar mais fino

Pedido direto de Marcos: afinar somente o contorno ao redor da Lua. Aro de
virada do dia reduzido de 8 para 4 pixels lógicos; trajetória e centros
preservados. Divisórias continuam em 8, moldura do dia em 6. Não altera
disco lunar, eclipse, layout, áreas de toque nem atualização. Cinco cenas
sintéticas comparadas com 0.3.45: somente 34 operações de stroke lunar
mudaram; demais operações efetivas e geometria iguais. Prévias desktop
antes/depois inspecionadas; execução física no iPhone não realizada.

## 0.3.47 — eventos de dia inteiro e pendências anteriores

Corrigida a omissão de eventos de dia inteiro quando a extensão visual das
pendências anteriores ocupava todas as faixas do dia seguinte. Nesse conflito,
a extensão necessária termina na meia-noite; o lembrete continua em seu dia de
origem e os dados reais não mudam. Atualize o mesmo projeto remoto na branch
`scripting`, sem apagar dados. Não altera permissões, evento, calendário, blur ou
preferências. Validado em simulação; execução no iPhone ainda não verificada.

## Scripting 0.3.48 — título dos quadros

- Primeira linha: fonte de 38 para 43 px lógicos e posição 2 px acima.
- Mantém a segunda linha de cada quadro no mesmo lugar e preserva bordas, pesos e alinhamentos.

## Scripting 0.3.49 — temperaturas sob os astros

- Substitui a curva térmica inferior e seus números por cápsulas coloridas abaixo dos astros. Reutiliza a paleta térmica contínua e seleciona texto preto ou branco pelo contraste.
- As barras de precipitação passam a crescer para baixo a partir da base dos astros. Mantém horários, escala de mm/h, grade, aniversários em primeiro plano e demais elementos independentes. A agenda ocupa 22 px da antiga faixa térmica para deixar livres os títulos abaixo das cápsulas, sem reduzir a altura das linhas.

## Scripting 0.3.50 — tipografia e leitura da chuva

- Temperatura sob o astro compartilha os 25 px lógicos da legenda das horas; primeira linha dos quadros de data cresce de 43 para 53 px na mesma âncora.
- Retira as gotas decorativas do gráfico e dos astros, mantendo raios, barras opacas, intensidade, horários e sentido descendente.
- Segmentos azuis reaparecem somente dentro da área de colisão com cada cápsula, atrás dos números. Reserva fixa de 10 px adicionais acima da primeira linha de agenda evita que as cápsulas maiores cubram eventos, sem alterar altura das linhas ou geometria da grade.

## Scripting 0.3.51 — alinhamento do clima e dos quadros

- A cápsula da virada fica na mesma linha das demais. Chuva e linha solar usam o centro vertical das cápsulas como origem; as cápsulas ficam à frente da chuva.
- Primeira linha de 53 para 43 px lógicos e solicitação de 10 px acima, limitada pelo contorno superior para não cortar os títulos; demais linhas, grade e áreas de toque preservadas.

## Scripting 0.3.52 — centro visual da linha solar

- Desce as cápsulas de temperatura em metade da espessura da faixa solar, incluindo a virada do dia. O centro agora coincide com o centro da faixa pintada, sem alterar chuva, linha solar, quadros ou grade.

## Scripting 0.3.53 — 2026-11-24

As cápsulas de temperatura de amanhã acompanham o desfoque existente do dia seguinte, incluindo a cápsula da virada. As temperaturas de hoje, a posição da linha solar e a camada da chuva permanecem iguais. Os eventos de dia inteiro ficam abaixo dos compromissos com horário de cada dia; eventos de vários dias são segmentados apenas para a disposição visual, sem alterar os compromissos no Calendário.

## Scripting 0.3.54 — 2026-11-24

A cápsula de temperatura sobre a divisória da meia-noite fica sempre nítida. As demais cápsulas do dia seguinte continuam acompanhando o desfoque existente. Sem mudança na composição da chuva, linha solar ou ordem dos eventos.

## Scripting 0.3.55 — 2026-11-24

- Remove os raios dos astros e das barras e os rótulos diagonais de dia/data da faixa desfocada. As barras de chuva no trecho futuro acompanham seu desfoque, atrás das cápsulas; a cápsula da virada segue nítida.

## Scripting 0.3.56 — 2026-11-28

- Remove o desfoque e o véu dos dias seguintes no widget. Eventos, cápsulas de temperatura e barras de chuva permanecem nítidos, sem mudar o alinhamento ou a ordem da agenda.

## Scripting 0.3.57 - 2026-11-29

- Remove do widget o aviso “Chuva em” e sua linha de chamada. As barras de chuva, a linha solar e as cápsulas de temperatura não mudam.

## Scripting 0.3.58 - 2026-12-02

- O widget exibe até cinco charts de agenda na janela visível. O indicador de excedentes (+N) não é um compromisso.

## Scripting 0.3.59

- A faixa da agenda é dividida em cinco linhas. Os charts agora usam toda a altura da linha, mantendo apenas uma pequena separação visual.

## Scripting 0.3.60

- Gotas azuis empilhadas para baixo substituem as barras de chuva. A altura total continua representando o volume, sem mudar a escala, o horário ou o restante do widget.

## Scripting 0.3.61

O widget desenha a temperatura no centro de cada astro, inclusive ao nascer, ao pôr do sol, à meia-noite e nos eclipses. Não há faixa numérica separada. Sol do amarelo quente ao laranja avermelhado; Lua do cinza azulado ao cinza ameno, sem alterar as fases. Sem leitura, permanece só o astro.

Nuvens ficam junto à divisória, separadas dos astros. Raio aparece sob a nuvem somente com sinal de trovoada no horário ou no radar. A geometria das gotas, a agenda de até cinco charts, o cabeçalho e o canal de atualização Git foram preservados. Teste local com dados fictícios e fontes substitutas; iPhone físico não verificado.

## Scripting 0.3.62

Alinhamento após ver a captura no iPhone: nuvens centradas no traço da linha solar; raios continuam abaixo. A temperatura usa formas vetoriais com limites conhecidos, sem depender da linha de base da fonte de cada aparelho. O centro do desenho dos números coincide com o centro circular do astro. Gotas e agenda mantêm a geometria anterior.

## Scripting 0.3.63

Virada sem o círculo inferior de dia da semana e sem aro lunar, com divisória até a moldura inferior. A faixa dos astros cresceu: centro comum e temperaturas na mesma fonte, peso e tamanho da legenda horária. Nuvens maiores mantêm o centro da linha solar. Aniversários agrupados por data são charts de dia inteiro na mesma grade, com fundo branco, contorno arco-íris e bolo vetorial com aro arco-íris. O teto de cinco charts e a prioridade de agenda permanecem. Gotas preservam horários e alturas, com origem deslocada junto à linha solar.

## Scripting 0.3.64

Restaurada a escala dos astros da 0.3.62; temperaturas fitadas e centralizadas por geometria vetorial no disco, evitando o deslocamento visto no iPhone. Nuvens ficam no tamanho maior da 0.3.63. Títulos, indicadores e aniversários são centralizados no espaço interno de seus charts; rótulos longos se ajustam e são abreviados somente quando necessário. A virada sem círculos, a altura e o teto de cinco charts permanecem.

## Scripting 0.3.65

Discos do Sol, da Lua e dos eclipses agora têm o mesmo diâmetro, igual ao da Lua da 0.3.64. Cada astro e sua temperatura usam o centro comum entre o topo do painel e a faixa de nuvens, no eixo de seu horário. Os traços de horizonte do nascer e do pôr do sol foram retirados; ficam apenas os raios simétricos. Linha solar, chuva, nuvens e charts preservados.

## Scripting 0.3.66

Textos de charts completos, centralizados e contidos na sua área. Quando uma linha fica estreita, o rótulo pode usar até três linhas e encolher proporcionalmente, sem reticências nem perda de caracteres. Em blocos extremamente finos, o texto pode ficar pequeno. Aniversários seguem a mesma regra; faixa do clima e limite de cinco charts mantidos.
A grade de charts agora termina logo acima da legenda de horas, reaproveitando a área anteriormente reservada à curva térmica, sem sobreposição à régua.

## Scripting 0.3.67

Títulos de eventos, lembretes e aniversários ficam inteiros em uma linha. Permanecem centrados no bloco quando cabem; quando não cabem, começam no bloco e seguem à direita, mantendo tamanho e centro vertical. Só a borda física do widget limita o que aparece na tela. Mantidos horários, altura máxima dos cinco charts e alinhamento dos astros.

A linha solar é pintada sobre as gotas de chuva, sem alterar horários, intensidade nem a camada separada de raios sob as nuvens.

## Scripting 0.3.68

Adiciona o marcador 0h sobre o eixo da divisória na régua inferior. Usa a mesma fonte monoespaçada regular, tamanho e cinza das horas noturnas, contorno fino para contraste e não interrompe a ligação da linha com a moldura.

## 0.3.69 — grade, moldura e nuvens

A grade horária começa na linha solar. A divisória contínua da meia-noite une o quadro de hoje à moldura inferior, atrás da Lua, sem ocultar a temperatura nem o 0h. Nuvens na linha solar ficam 10% maiores e mais opacas; aparecem com condição de nuvem/precipitação ou cobertura relevante no próprio dia, nunca só por probabilidade isolada. Validação em Canvas simulado; iPhone físico não verificado.

## 0.3.70 — temperaturas em negrito e toques na linha solar

A renderização vetorial das temperaturas usa traço em negrito, preservando centro, diâmetro, contraste e legenda de horas. Acima do centro da faixa solar abre Weathergraph; na linha e abaixo abre Calendário, com a data do toque e abertura simples se o iOS rejeitar o link datado. O recarregamento local limitado permanece. Testes com agenda sintética, escala de iPhone/iPad e Canvas de desktop; abertura em iPhone físico pendente.

## 0.3.71 — Ponte privada somente para os Lembretes

Atualize o mesmo projeto pelo Git no app Scripting. Abra Calendar Timeline Scripting e toque em **Ativar ponte de Lembretes**; o pareamento existente é preservado. Use **Sincronizar Lembretes** ou o Intent do projeto no Atalhos para atualizar. O iOS não executa a fila imediatamente por demanda do chat.

O widget e os toques continuam locais, sem rede da ponte. O snapshot envia somente os lembretes datados da semana atual e seguinte, sem notas na listagem. Não envia eventos, não executa comandos de calendário, nem retoma filas legadas. Uma consulta sem captura recente não significa que a lista está vazia. Alterações só ficam confirmadas após a releitura no iPhone. A opção **Pausar ponte** não remove dados nativos nem o pareamento.

Validação local: `node tests/scripting-reminders-bridge.cjs`. O pareamento, a fila do servidor e a aplicação física precisam ser conferidos no iPhone.

## 0.3.72 — Sincronização no refresh e inventário de Lembretes

Após a ativação da ponte, cada atualização real do widget tenta sincronizar os Lembretes por até 4,2s, em paralelo com a preparação local. Um toque também solicita recarga e tenta sincronizar, por até 2,3s no total: Weathergraph acima da linha solar e Calendário de hoje abaixo. Se a rede falhar, a navegação e o desenho continuam. O iOS define a frequência; nenhuma garantia de sincronização instantânea com a tela bloqueada.

Para uma consulta única sem a janela de duas semanas do serviço, abra o projeto e use **Copiar todos os lembretes pendentes**. A lista inclui pendentes sem data, vencidos e futuros e os dados de recorrência disponíveis; não expande ocorrências e não copia notas, calendários de eventos ou concluídos. Cole só na conversa privada onde pediu a consulta. Se houver várias partes, o botão informa quantas.

## 0.3.73

Compatibilidade com a reserva de comandos no serviço existente: envelopes antigos podem não incluir data de criação. O servidor real expira comandos após 24 horas antes de reservar. A execução exige tipo Lembrete, token e reserva válida de curta duração. Quando há data de criação, comandos anteriores à restauração ainda são recusados. O widget dispõe de até 6s em paralelo para a rodada; o toque mantém seu limite curto.

## 0.3.77

Nuvens e gotas aparecem na frente da moldura, inclusive na linha da meia-noite. Astros ficam na frente das nuvens; a linha solar continua na frente das gotas.

## 0.3.76

A moldura fica opaca e em primeiro plano sobre nuvens e gotas, inclusive na virada do dia. Os astros continuam na frente das nuvens.

## 0.3.75

- Nuvens ligeiramente maiores e mais altas, atrás dos astros, com a base abaixo da linha solar. A chuva começa na base e mantém sua escala de volume; raios continuam abaixo das nuvens.
- A primeira linha do quadro de hoje usa a mesma fonte e altura dos outros dias.
- Moldura de hoje e linhas de virada com espessura de 4 px no desenho-base.

## 0.3.74

Os títulos dos charts começam na margem esquerda e continuam centralizados na vertical. Títulos compridos continuam em uma linha e podem ultrapassar o fim do chart. Ao cruzar a meia-noite, os charts começam no primeiro espaço disponível do novo dia. Eventos reais em andamento mantêm sua faixa; a extensão visual de um lembrete pendente cede lugar quando há conflito. O limite de cinco charts no widget não muda.

## Atualização 0.3.78 — aniversários de hoje

Na janela móvel, o aniversário de hoje ocupa uma vaga livre após os compromissos do próprio dia, antes de selecionar os charts de amanhã. O limite de cinco e o visual dos aniversários permanecem iguais. A atualização não altera a ponte nem o Calendário da Apple.

## Atualização 0.3.79 — cinco charts por dia

Cada dia civil tem seu próprio limite de cinco charts e seu próprio +N para o que ficou oculto. Aniversários agrupados ocupam um chart do próprio dia. Os charts existentes continuam ocupando suas faixas, inclusive nas transições de meia-noite.

## Atualização 0.3.80 — +N acima dos charts

O retângulo com os excedentes fica em uma faixa acima das barras do próprio dia, sem cobrir nem encurtar os títulos. As cinco linhas, a moldura, as ações de toque e a ponte continuam iguais.

## Atualização 0.3.81 — +N sobre o último chart

O contador fica no último chart visível de cada dia. Não cria linha, não altera a altura dos cinco charts e não passa pela virada do dia.

## Atualização 0.3.82 — visual do +N

O +N usa a altura e o contorno dos charts e a mesma fonte, peso, tamanho e margem do título. Continua sobre a última linha e não acrescenta espaço ao layout.

A Lua mantém o mesmo diâmetro e a temperatura centralizada, com mais contraste e um arco iluminado legível nas fases finas próximas da Lua nova.

## Scripting 0.3.83 - margem do contador diário

O +N fica na última linha já ocupada, com a borda direita no mesmo recuo dos charts junto à divisória de cada dia. Se o chart terminar antes, o contador fica alinhado à direita naquela mesma linha, sem esticar o compromisso ou criar outra linha. Em dias cortados pela borda física, o contador respeita o contorno do widget.

## Scripting 0.3.84 - transição às 6h

Na janela móvel, eventos de dia inteiro e aniversários do dia seguinte começam visualmente às 6h. Os lembretes pendentes de hoje podem continuar até esse mesmo horário sem serem interrompidos por esses charts. Eventos com hora marcada mantêm o horário real, e o Calendário e os Lembretes da Apple não são alterados.


## Scripting 0.3.85 - charts de dia inteiro e titulos

Na janela movel, eventos de dia inteiro e aniversarios de hoje podem chegar ate as 06:00 do dia seguinte, sem alterar datas salvas. Eventos com hora marcada continuam no horario real, em outra faixa quando houver vaga. Quando um aniversario divide a linha com um lembrete de ontem, o titulo do lembrete pode usar parte da area livre antes do bolo, sem sobrepor o nome.

## Scripting 0.3.86

O bolo e o nome do aniversariante comecam na margem normal do seu chart, mesmo com outro titulo sobreposto.

## Scripting 0.3.87

- Visual minimalista: cabeçalho plano, cores de clima discretas e compromissos em superfícies escuras com acentos na cor do calendário.
- Fontes mais leves, com menos contorno. A intensidade visual da chuva e do brilho solar foi reduzida sem alterar os dados ou horários.
- Mantém a janela móvel, os toques, a virada, os aniversários e o limite de cinco itens por dia.

## Scripting 0.3.88

- Fundo idêntico ao Ativos e ao Anéis de Passos, incorporado ao widget. Dias e clima continuam identificados pelos textos, ícones e pela moldura, sem painéis escuros sobre o fundo.
- A moldura contorna só o cartão da data de hoje. A divisória da meia-noite é uma linha fina, independente da moldura.

## Scripting 0.3.89

- Faixa superior fixa por semana civil, de domingo a sábado. As duas linhas de domingo têm a mesma borda à direita e as duas de sábado, à esquerda. Os demais dias ficam centralizados. A linha do tempo abaixo continua acompanhando a hora atual, independentemente do cabeçalho.

## Scripting 0.3.90

- Janela translucida sem borda, atras dos textos e dos icones, acompanha o mesmo intervalo da timeline de baixo. O dia de hoje fica em negrito.
- No sabado a janela termina visualmente na borda direita, sem destacar o domingo passado; a nova semana aparece no primeiro refresh de domingo.

## Scripting 0.3.91

- Os sete dias do cabecalho usam o mesmo tamanho de fonte e compartilham as mesmas alturas das duas linhas. Domingo continua alinhado a direita e sabado a esquerda.

## Scripting 0.3.92

- Primeira linha dos sete dias ligeiramente maior e mais alta, mantendo a linha de clima no mesmo lugar e os alinhamentos de domingo e sabado.

## Scripting 0.3.93

- Os titulos ficam mais altos e maiores de novo, com vazios iguais entre os sete rotulos. A segunda linha mantem a mesma altura e acompanha o alinhamento de cada rotulo.

## Scripting 0.3.94

- O cabecalho ganha mais respiro entre as datas e o clima, com temperaturas ligeiramente maiores. As duas linhas sobem para equilibrar as margens verticais da janela translucida.

### 0.3.176

Percentual diário à direita dos cinco traços: dado diário direto quando disponível; caso contrário, proporção dos cenários do NOAA GEFS via Open-Meteo que preveem pelo menos 0,1 mm de chuva no dia local. Usa até 31 cenários (mínimo de 25), uma consulta para a semana e cache local de três horas, sem chave nova. As faixas horárias e a timeline inferior mantêm as fontes e regras anteriores.

### 0.3.177

A previsão diária é preenchida mesmo quando o modelo horário reutilizado foi salvo antes dessa fonte; tentativas temporariamente sem resposta aguardam três minutos. Ao lado dos cinco traços, a barra cinza recebe a cor da chuva na proporção diária, o número ganha azul e 0% permanece cinza. Um traço indica falta de dado, não ausência de chuva.

### 0.3.178

Removida a barra sob o percentual. Os cinco retângulos usam a altura visível do número, com o conjunto centralizado por quadro. O azul do número continua proporcional à chance; 0% fica cinza.

### 0.3.179

A base visível dos dígitos do percentual passa a compartilhar a mesma coordenada inferior dos cinco retângulos, independente da âncora de texto do iOS. Nenhuma mudança nas cores, fontes de previsão ou na timeline inferior.

### 0.3.180

O 100% usa o mesmo azul, totalmente opaco, do retângulo de maior chance. Os algarismos ficaram mais grossos, mantendo a altura e a base alinhada. O cinza de 0% e as gotas da timeline inferior não mudaram.
