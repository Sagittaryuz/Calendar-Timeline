## Scripting 0.3.141 — 2026-12-11

- Remove os dois traços da 0.3.140 e restaura o fundo do Ativos; ajusta a simulação nos aros com amostras do fundo e máscaras cromáticas que não dependem de `screen`.
- Validação sintética e limitação de visibilidade no fundo de baixo contraste registradas em `scripting/README.md`.

## Scripting 0.3.140 — 2026-12-11

- Acrescenta dois traços neutros discretos ao fundo para tornar visível a ampliação nas bordas das lentes, com desenho do traço refratado independente de `screen`.
- Prévia e testes sintéticos; a validação física continua pendente.

## Scripting 0.3.139 — 2026-12-11

- Amplia o fundo nas extremidades das duas lentes e desloca canais do próprio fundo em sentidos opostos; inclui a camada solar/noturna prévia ao conteúdo na moldura inferior.
- Validação sintética e limitações de composição e desempenho registradas em `scripting/README.md`.

## Scripting 0.3.138 — 2026-12-11

- Refina a simulação do vidro nos dois aros com lente gradual e franja cromática discreta; preserva o fundo contínuo e o interior inferior. Sem alegação de Liquid Glass nativo.

## Scripting 0.3.137 — 2026-12-10

- Estende o PNG do Ativos atrás dos dias, retirando a camada preta e o fade da 0.3.136; preserva refração e painel inferior.

## Scripting 0.3.136 — 2026-12-10

- Aplica o PNG compartilhado com Ativos ao fundo externo e uma transição curta para a área preta dos dias.
- Preserva as operações de refração e do painel inferior. Comparação sintética e ressalvas em `scripting/README.md`.

## Scripting 0.3.45 — 2026-11-14
- Timeout cobre também o corpo da resposta HTTP na primeira carga.
- Logs locais de callbacks Canvas e contadores raster, sem conteúdo da agenda.
- Testes de primeira carga offline/sem cache/permissões negadas e falhas tardias.
- A causa da tela preta nos aparelhos relatados ainda não foi comprovada.

## Scripting 0.3.44 — 2026-11-14
- Removidos validadores de seleção diária aposentados e limpeza repetida de armazenamento no carregamento.
- Replay Canvas evita estilos não usados e atribuições redundantes; layout e ordem de pintura preservados.
- Intents antigos continuam abrindo o Calendário. Toques atuais e refresh não mudam.
- Dez renderizações sintéticas pixel a pixel e contagem de chamadas; desempenho físico iPhone não medido.

## Scripting 0.3.42 — 2026-11-11

- Coloca os nomes dos aniversariantes acima das barras azuis de chuva sem mudar sua posição ou duplicar o texto.
- Mantém o blur do dia seguinte quando a regra existente se aplica e preserva os demais elementos de primeiro plano.
- Suíte Scripting, checagem de importações e prévias sintéticas com chuva cruzando os nomes aprovadas localmente. Validação física no iPhone pendente.

## Scripting 0.3.20 — 2026-10-26

- Corrige a regressão da 0.3.19 que cortou todos os títulos no aparelho: remove a conversão de métricas verticais externas em offsets e desenha o cabeçalho com coordenadas absolutas.
- Mantém fonte 25,5, caixas de linha centradas, quadros originais, margens, cantos, dados, Bridge, curva térmica e toques.
- Novo teste contrafactual reproduz Y negativo no adaptador real anterior e passa no hotfix; compilação, suíte, visual e pacote aprovados localmente. Captura física inspecionada; reteste do hotfix no iOS ainda pendente.

## Scripting 0.3.19 — 2026-10-26

- Reduz todos os títulos para SFMono-Heavy 25,5, o maior valor uniforme validado em passos de 0,5, sem comprimir glifos.
- Centra o conjunto horizontal e verticalmente, com métricas comuns de linha e bordas DOM direita / SAB esquerda alinhadas a L2.
- Mantém os quadros originais, margens, cantos, charts, curva térmica, Bridge, dados e toques; não aplica a proposta de recuo/redimensionamento rejeitada.
- Compilação, suíte, visual, 80 cenas e pacote de 25 arquivos aprovados localmente. SFMono/WidgetKit físico pendente. Evidências em docs/header-centering-0.3.19.json.

## Scripting 0.3.18 — 2026-10-26

- Uniformiza os sete títulos em SFMono-Heavy, 38 unidades do motor, sem exceção por hoje/fundo/feriado.
- Ajusta apenas espaçamento interno e posições das linhas em DOM/SAB, mantendo seus alinhamentos por L2 e os limites externos. Não comprime os glifos.
- Mantém os cliques 0.3.17, Bridge, dados, contorno e curva térmica. Compilação, suíte, visual, 40 cenas tipográficas e pacote de 25 arquivos aprovados localmente; iOS físico pendente. Relatório: docs/header-typography-0.3.18.json.

## Scripting 0.3.17 — 2026-10-26

- Restaura abertura direta do Calendário nos charts de eventos/lembretes.
- Restringe RefreshCalendar à legenda de horas e faixa/curva térmica exportada pelo motor; preserva as sete seleções e todas as operações de desenho da 0.3.16.
- Compilação, suíte, limites em sete tamanhos, repetição e pacote de 25 arquivos aprovados localmente. Toques/abertura/arbitragem nativos no iOS pendentes. Evidências em docs/hit-areas-0.3.17.json.

## Scripting 0.3.11 — 2026-10-24

- Área invisível de atualização na legenda de horas, alinhada ao desenho real em médio/extragrande.
- Mantém seleção de dias, link e recarga global; testes locais aprovados, toque nativo pendente.

## Scripting 0.3.10 — 2026-10-24

- Remove ícone de refresh da timeline; recarga global solicitada por Codex/Popular.
- Preserva dias, links, pareamento, intenção/atalho de atualização. Testes locais aprovados; execução nativa global pendente.

## Scripting 0.3.9 — 2026-10-24

- Botão de atualização também volta a timeline para hoje, antes da consulta, inclusive quando a rede falha.
- Rótulo acessível atualizado; regressões locais aprovadas. Toque nativo pendente.

## Calendar Timeline Scripting 0.3.8 — 2026-10-24

- Botão de atualização por AppIntent no canto inferior direito, com cache preservado.
- O botão consulta a agenda/lembretes nativos, sincroniza a ponte dentro do orçamento e tenta renovar o clima sem impor o cache rápido de 15 minutos. A seleção do dia é preservada e o cache continua disponível em falhas.
- Testes locais aprovados; validação do toque nativo pendente.

## Scripting 0.3.7 — 2026-10-24

- Prioridade das cores de sábado/domingo/feriado inclusive em hoje; mesma cor no quadro, timeline e curva.
- Curva inferior esquerda do sábado independente do canto externo direito; máscara dos vizinhos mantém o offset real.
- Três linhas centralizadas verticalmente em todos os quadros.
- Verificação Canvas de sete seleções e quatro cenários de datas especiais; validação física pendente.

# Histórico da edição Scripting

## 0.3.6 — 23/10/2026

- Suporte ao widget systemExtraLarge horizontal do iPad, usando dimensões reais, proporção preservada e áreas de toque reposicionadas.
- Mantém o formato médio e o pacote de 25 arquivos; não reativa extensões Pro.
- Testes de quatro geometrias e da entrada real médio/extragrande aprovados. Verificação física em iPad pendente.


## 0.3.5 — 23/10/2026

- Retorna à estrutura de 25 arquivos da 0.2.15, retirando as extensões Pro e bundles do pacote ativo; preserva fontes e histórico.
- Motor, desenho e outros 16 arquivos são byte a byte iguais à base. Mantém só sete arquivos com diferenças pequenas: versão/textos, ponte prioritária, recorrência, intervalo e link direto.
- Testes da base e de recuperação aprovados, incluindo 18 hashes originais e conclusão recorrente sem repetição. Aceitação no iPhone pendente.


## 0.3.4 — 23/10/2026

- Recuperação com entradas autocontidas, versão embutida e namespace do SDK, preservando detalhes da 0.3.3.
- Fontes editáveis em scripting/entrypoints; geração determinística por npm run build:scripting.
- Diagnóstico independente de inicialização e diagnose.tsx para conferir arquivos, hashes e APIs sem ler agenda/credenciais.
- Testes locais do pacote distribuído aprovados. Causa exata do erro genérico e compilação/renderização no iPhone ainda não confirmadas.


## 0.3.2 — 23/10/2026

- Corrige interrupção da ponte em segundo plano: aguarda sincronização antes de Widget.present encerrar o contexto.
- Processa comandos antes da captura completa da agenda e evita a captura redundante após escrita. Orçamento do widget: até 8 segundos.
- Mantém solicitação de atualização em 1 minuto; execução efetiva continua sob controle do iOS.

## 0.3.1 — 23/10/2026

- Ponte pessoal permite editar/concluir/reabrir lembretes recorrentes, preservando regras, notas e alarmes.
- Capacidade explícita distingue cliente antigo; diário impede segunda gravação após resultado não confirmado.
- Servidor privado atualizado sem novo plugin, pareamento ou perda de dados. Testes SQLite/mocks aprovados; iPhone pendente.

## 0.3.0 — 23/10/2026

- Incorpora o registro de tentativas da 0.2.15.
- Detalhes diários, conflitos, intervalos e criação por frase com revisão/releitura.
- Assistente, Central de Controle, painel Início e preferências exportáveis.
- Corpo abre Calendário diretamente; seleção de dia sem espera de rede.
- Solicita atualização em 1 minuto, configurável. Geometria preservada.
- Testes locais/mocks/Canvas aprovados; execução nativa ainda não confirmada.

Versões anteriores: `scripting/README.md` e tags Git.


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

## Scripting 0.3.47 — 2026-11-19
- Evento de dia inteiro do próximo dia pode recuperar uma faixa ocupada apenas
  pela extensão visual artificial de pendências do dia anterior.
- Limita somente essa extensão/título à meia-noite, sem mudar agenda ou vencimentos.
- Preserva desenho quando não há conflito, eventos noturnos reais e outras famílias.
- Regressão sintética e prévia comparativa; validação física no iPhone pendente.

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
