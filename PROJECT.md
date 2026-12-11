# Calendar Timeline — edição Scripting Pro

Fonte: `Sagittaryuz/Calendar-Timeline`, branch `scripting`, pasta
`scripting/scripts/Calendar Timeline Scripting`. Base 0.2.15 incorporada à 0.3.0,
incluindo diário local de falhas. Originais Scriptable e outros produtos preservados.

TSX nativo com motor existente. Detalhes diários calculados no aparelho; criação
reutiliza diário/releitura da ponte. IA local opcional ou envio escolhido pelo usuário.
Nenhum backend novo ou migração de credenciais. Links diretos e App Intents.
Arquitetura/ativação em `scripting/PRO.md`, critérios em `PLANS.md`.

Padrão: `Sagittaryuz/development-standards`, commit
`722279eb8ec4bac318f8fa2ad50ac34b128e90dc`, GIT-FIRST 1.0.1, WEBAPP-WORKFLOW 1.2.3.
Git é origem; Drive recebe cópia privada com histórico recuperável.

Na alteração visual Scripting 0.3.136, a referência de padrões foi consultada no
commit `3228b23528d12f0631c8446cf60b6a3a5719e75e`, proporcionalmente ao escopo.
Na suíte histórica, 29 de 51 testes passaram; os outros 22 também falharam com
os mesmos erros na base 0.3.135. Testes específicos da alteração e a comparação
Canvas de três tamanhos passaram; a execução nativa no iPhone não foi verificada.


## Scripting 0.3.3 / ponte 0.4.0 — campos detalhados

Notas em eventos e lembretes: substituir, acrescentar ao fim/início ou limpar explicitamente. Eventos: localização textual, link HTTP/HTTPS e coordenadas. Lembretes: prioridade 0 a 9. Ambos: substituir/remover alertas absolutos, relativos (segundos) ou por entrada/saída de uma região. Campos omitidos são preservados. Localização de lembretes é configurada no alerta; não há campo textual nativo documentado. Não há geocodificação automática.

A captura semanal continua sem notas, endereços ou alarmes. bridge_request_details solicita leitura pontual sem salvar o item; após execução no iPhone, bridge_get_item(includeDetails=true) retorna os detalhes e sua revisão por até 30 minutos. Edições desses campos exigem expectedDetailsRevision além da revisão principal. Mudança somente nas notas também bloqueia edição conflitante. Marcadores internos de recuperação são preservados e não aparecem nas notas compartilhadas. Clientes antigos não executam comandos detalhados (protocolo 2 necessário).

Atualize o mesmo projeto no Scripting para 0.3.1; mantenha pareamento/armazenamento. O painel Pro e a abertura direta do Calendário foram preservados. Configuração de alerta confirmada por releitura não comprova entrega da notificação; localização requer permissão e teste físico. Sem execução contínua garantida com iPhone bloqueado. Séries, participantes e exclusão permanecem fora das escritas.

Validação: SQLite real com APIs Scripting simuladas, notas Unicode/multilinha, acrescentar/limpar, localização/link/coordenadas, prioridade, alertas, conflito só nas notas, recuperação após ACK perdido, isolamento de clientes antigos e privacidade da captura semanal. Nenhum item real foi alterado durante a implantação. Falta validar novos campos e disparo dos alertas no iPhone.

## 2026-11-12 — Scripting 0.3.43: +N diário

Pedido direto: restaurar a indicação dos eventos/lembretes excedentes de hoje.
Referências recebidas foram vistas, sem copiar agenda pessoal para o repositório.
Reprodução local confirmou que o carryover de lembretes após 12h até 06h do dia
seguinte deslocava a tentativa de badge para fora do dia; a checagem de limite
então o rejeitava. Correção mínima: restringir a âncora do lembrete à porção do
seu dia, mantendo duração e disposição. Não confundir itens passados mostrados
pelo Calendário com excedentes ativos do widget. A ponte remota só continha
captura de 28/10, portanto não serviu para comprovar os registros de 12/11.
Testes sintéticos e prévias em docs/previews; validação física no iPhone pendente.

## 2026-11-14 — Scripting 0.3.44: renderização sem alteração visual

Pedido direto de Marcos: investigar resquícios de navegação por dia e otimizar
somente o processamento do desenho, preservando estética e timeline em tempo real.
A produção já ignora a seleção antiga; os intents antigos continuam como aliases
que abrem o Calendário, para não quebrar widgets renderizados antes da migração.
Retirados validadores sem consumidores e a exclusão de `selected-day` em cada
carregamento. Um registro antigo, se existir, permanece ignorado; nenhum cache de
agenda, clima ou pareamento é removido. Refresh por toque e política de 1 minuto
permanecem iguais (execução efetiva depende do iOS).

No replay Canvas, cada operação configura somente estilos que usa e evita repetir
fill/stroke/lineWidth iguais. O cache é local a uma chamada e invalidado antes dos
pintores especializados; save/restore, ordem, paths, textos, cores e clips não mudam.
Teste de regressão compara com d7310b6 em dez renderizações sintéticas (cinco
cenas com e sem agrupamento raster): pixels idênticos. No caminho raster,
16.198 → 1.802 atribuições de estilo (89% a menos); sem raster,
961.351 → 315.401 (67% a menos). Isso mede chamadas redundantes removidas,
não ganho percentual no tempo ou no iPhone.
Não foi identificada causa comprovada para a latência específica do aparelho.

## 2026-11-14 — Scripting 0.3.45: primeira carga e diagnóstico Canvas

Relato: tela inicial preta após importar/reconstruir em dois iPhones de amigos e
primeira carga demorada no iPad. Sem logs/execução nesses aparelhos: a causa real
não foi identificada e a atualização não é declarada solução comprovada do relato.

Reprodução sintética confirmou uma espera ilimitada em `res.text()` depois dos
headers HTTP. Agora o prazo existente cobre headers e corpo. HTTP 401, JSON
inválido, headers/corpo pendentes, falta de cache, localização indisponível,
permissões locais negadas e rede offline foram exercitados sem usar agenda real.
Canvas desenha em callbacks posteriores a Widget.present: acrescentados registros
locais de espera, entrada, primeira camada concluída e primeira exceção. Uma
primeira camada concluída não significa que todo o widget foi renderizado.
O diagnóstico é reiniciado por execução, falhas de Storage não interrompem a pintura,
e nenhum conteúdo de eventos/lembretes é adicionado aos logs. Contadores raster
registram quantidade/bytes PNG e estimativa de pixels RGBA, não memória total iOS.

Não se alteraram permissões, calendário nativo, pareamento, visual ou limites de
atualização do iOS. Não reinstalar/apagar dados para aplicar a atualização. Próximo
passo se persistir no aparelho: ler diagnóstico do widget/Canvas no app e conferir
versão de Scripting/iOS, sem presumir falta de permissão ou limite de memória.

## 2026-11-14 — Scripting 0.3.46: aro lunar mais fino

Pedido direto de Marcos: afinar somente o contorno ao redor da Lua. Aro de
virada do dia reduzido de 8 para 4 pixels lógicos; trajetória e centros
preservados. Divisórias continuam em 8, moldura do dia em 6. Não altera
disco lunar, eclipse, layout, áreas de toque nem atualização. Cinco cenas
sintéticas comparadas com 0.3.45: somente 34 operações de stroke lunar
mudaram; demais operações efetivas e geometria iguais. Prévias desktop
antes/depois inspecionadas; execução física no iPhone não realizada.

## 2026-11-19 — Scripting 0.3.47: evento de dia inteiro após carryover

Pedido direto de Marcos: evento de dia inteiro do dia seguinte ausente do widget.
Referências pessoais inspecionadas, sem copiar imagens ou títulos ao repositório.
Reprodução no motor real: seis faixas de lembretes prolongadas artificialmente até
06h ocupavam a grade seguinte; o evento era reduzido a overflow. A ponte conectada
estava fora do período solicitado, portanto não foi usada para afirmar ausência.

Correção mínima na seleção: somente quando um evento de dia inteiro não encontra
faixa livre, encerra na meia-noite a continuação visual dos lembretes anteriores
que bloqueiam uma faixa, recortando também seus títulos. Preserva o lembrete em
seu dia de origem. Não desloca datas reais, não altera registros, não libera
faixas ocupadas por eventos reais ou lembretes do próprio dia. O blur de amanhã,
aniversários, layout, atualização e as demais famílias permanecem.
Sem evento/conflito, desenho comparado com a versão anterior é idêntico.

Regressão: tests/scripting-all-day-carryover.cjs, 30 cenas em America/Sao_Paulo,
múltiplos eventos, proteção de eventos noturnos e imutabilidade da entrada.
Prévia sintética: tools/preview-scripting-all-day.cjs. Não é captura nativa;
atualização e execução física no iPhone ainda não verificadas. Não regenerar o
motor pela antiga ferramenta build-scripting.cjs (ela reconstrói uma base histórica).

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

## Scripting 0.3.58 — limite de charts

- Pedido direto de Marcos: exibir até cinco charts de agenda no widget inteiro, mesmo se dividirem uma linha ou se a janela atravessar a meia-noite. Mantida a ordem de prioridade do seletor; o indicador de excedentes continua separado. Nenhum item de agenda é alterado.
- Validação: 13 cenários sintéticos do limite no motor de desenho e 81 cenários de excedentes. O comparativo climático histórico falha na faixa solar também em 0.3.57, sem esta alteração. Renderização física no iPhone pendente.

## Scripting 0.3.59 — cinco faixas de altura integral

- Pedido direto de Marcos: distribuir os cinco charts pela altura disponível da agenda, sem faixa reservada ao sexto. Os charts usam a altura da faixa com uma folga de 4 px na escala de desenho, incluindo espaço para o contorno das pendências. Faixas de clima, horários e cabeçalho não são redimensionadas.
- Validação: 14 cenários de ocupação e altura, 81 de excedentes e 30 de continuidade/dia inteiro; prévia desenhada com dados sintéticos. O comparativo histórico de chuva/faixa solar ainda falha, como em 0.3.58. Falta conferir no aparelho.

## Scripting 0.3.60

- Substitui as barras descendentes de volume por gotas azuis empilhadas. Mantém a origem na faixa solar, os horários, a escala da precipitação e os cinco charts de agenda.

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

## Scripting 0.3.81 — contador diário na última linha

A indicação de itens ocultos é uma sobreposição no último chart do dia. A versão 0.3.80 reservava uma faixa acima; o novo layout recupera essa altura sem mudar a seleção ou o limite diário.

## Scripting 0.3.82 — contador no estilo do chart

Mantém a sobreposição da última linha, com a altura do chart, o mesmo desenho de borda e a tipografia compartilhada com os títulos da agenda.

O ícone lunar deixava a minguante fina toda escura por arredondamento à Lua nova. A região iluminada volta a aparecer no lado correspondente, com largura mínima de desenho, sem alterar o diâmetro, a temperatura ou o evento de eclipse.

## Scripting 0.3.83 - margem do contador diário

O +N fica na última linha já ocupada, com a borda direita no mesmo recuo dos charts junto à divisória de cada dia. Se o chart terminar antes, o contador fica alinhado à direita naquela mesma linha, sem esticar o compromisso ou criar outra linha. Em dias cortados pela borda física, o contador respeita o contorno do widget.

### Scripting 0.3.84

Na janela móvel, itens de dia inteiro do próximo dia entram na grade às 06:00 (incluindo aniversários), sem encurtar o carryover pendente. A data civil usada para agrupar e contar os charts, os horários reais e a ponte não mudam. Se houver dois itens na mesma linha, o texto anterior pode ultrapassar a barra apenas até o próximo chart.


## Scripting 0.3.85

Na janela movel, eventos de dia inteiro e aniversarios de hoje podem chegar ate as 06:00 do dia seguinte, sem alterar datas salvas. Eventos com hora marcada continuam no horario real, em outra faixa quando houver vaga. Quando um aniversario divide a linha com um lembrete de ontem, o titulo do lembrete pode usar parte da area livre antes do bolo, sem sobrepor o nome.

## Scripting 0.3.86

Birthday cake and title stay anchored to their own chart. Adjacent long labels can overlap; birthday text paints above the overflow. The 06:00 rule is unchanged.
