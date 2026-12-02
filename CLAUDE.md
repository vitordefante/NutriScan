# NutriScan — contexto do projeto

TCC / projeto de portfólio de Engenharia de Software (Católica SC), linha **Aplicações Mobile**.
Prazo de entrega: **30/11/2026**. RFC já entregue. Desenvolvedor solo, com experiência em JavaScript/TypeScript.
Prioridade: **entregar um app de qualidade e funcional** para demo ao vivo. A banca é tolerante com os requisitos formais do guia; não gastar tempo com burocracia de processo.

Responda e documente em **português do Brasil**.

## O que é o app

Aplicativo que analisa **alimentos e cosméticos** a partir do código de barras (com leitura do rótulo por foto quando o produto não está na base) e retorna:

- nota/rating de qualidade, com explicação de **por que** o produto recebeu aquela nota;
- alertas de ingredientes e aditivos potencialmente danosos;
- **alternativas melhores** do mercado brasileiro (mesma categoria, nota maior);
- **mapa de produtores rurais locais** (o que vendem, endereço/ponto de venda, contato), com dados coletados presencialmente pelo autor.

Objetivo: incentivar consumo mais consciente, com base em fontes reconhecidas e também na opnião pessoal do desenvolvedor (viés naturalista / anti processados).

## Fluxos principais (demo)

1. Escanear alimento → análise (nota, lupa ANVISA, NOVA, aditivos) → alternativas + produtores próximos.
2. Escanear cosmético (ou fotografar a lista de ingredientes) → análise de ingredientes com alertas.
3. Abrir mapa → filtrar produtores por categoria → detalhe → contato (WhatsApp).

Extras: histórico de escaneamentos e log de exposição (sincronizados com a conta do usuário), foto do rótulo como fallback quando o produto não está na base (fase 4).

## Stack

- **App:** Expo (React Native) + TypeScript + Expo Router.
  - `expo-camera` para leitura de código de barras.
  - `react-native-maps` (Apple Maps no iOS).
  - `expo-sqlite` para histórico/cache local.
- **API:** Node.js + TypeScript + Fastify, testes com Vitest.
- **Banco:** PostgreSQL (local via Docker Compose).
- **Fontes de dados de produtos:** API do Open Food Facts (alimentos) e Open Beauty Facts (cosméticos), filtrando Brasil quando aplicável.
- **Hospedagem:** a definir (há GitHub Student Developer Pack com créditos de nuvem).

## Estrutura do repositório

Monorepo com **npm workspaces** (`package.json` na raiz):

```
/app               → @nutriscan/app — Expo SDK 58 + Expo Router (rotas em app/src/app/)
/api               → @nutriscan/api — Fastify + Zod + Drizzle + Vitest
/packages/shared   → @nutriscan/shared — SOMENTE tipos de domínio (usar `import type`)
docker-compose.yml → Postgres 17 para desenvolvimento
```

- `app/AGENTS.md` tem regras do Expo que valem aqui: **a API do Expo muda a cada SDK — consultar a doc da versão (docs.expo.dev) antes de usar qualquer API do Expo/RN**, e instalar libs do app com `npx expo install` (dentro de `app/`).
- API: `buildApp(deps)` em `api/src/app.ts` monta o servidor sem abrir porta; dependências (banco etc.) são injetadas para os testes usarem fakes. Módulos em `api/src/modules/<nome>/`.
- TypeScript ~6.0 em todo o repo (versão fixada pelo Expo SDK 58).

## Comandos (na raiz)

```bash
npm install          # instala tudo (app, api, shared)
npm run db:up        # sobe o Postgres (Docker Desktop precisa estar aberto)
npm run db:migrate   # cria/atualiza as tabelas (rodar após db:up e após mudar api/src/db/schema.ts + db:generate)
npm run dev:api      # API em http://localhost:3333 (GET /health, GET /produtos/:barcode)
npm run dev:app      # Expo (Metro)
npm test             # testes da API (Vitest)
npm run typecheck    # tsc em todos os pacotes
npm run format       # Prettier
npm run producao:pedidos   # aprova/recusa pedidos do mapa no banco de produção (api/.env.producao)
npm run producao:migrate   # migrações no banco de produção
```

- `api/.env` é criado a partir de `api/.env.example` (não vai para o Git).
- O npm desta máquina bloqueia scripts de instalação por padrão (`npm install-scripts ls`); esbuild e fsevents não precisam deles.
- Xcode 27: o simulador fica no app **DeviceHub** (`/Applications/Xcode.app/Contents/Applications/DeviceHub.app`).

## Decisões tomadas

- **Produtores:** modelo híbrido — o autor cadastra os produtores visitados (importados por script de um arquivo local `api/data/*.local.json`, fora do Git, pois o repositório é **público**) + formulário "Quero aparecer no mapa" que gera pedido pendente para aprovação. Produtor não tem login próprio: uma conta comum do app é ligada a ele por convite (fase 7b) para cuidar do catálogo.
- **Contaminantes** (mercúrio, arsênio, agrotóxicos, PFAS, microplásticos): alerta de **exposição potencial** inferido por categoria/ingrediente, com fonte (ex.: PARA/ANVISA); nunca "este produto contém". Peso pequeno na nota.
- **Contas:** e-mail + senha implementados na API (`@fastify/jwt` + argon2); token no app em `expo-secure-store`. Escanear funciona sem login; log de exposição exige conta e sincroniza na API.
- **Nota:** 0–100, exibida como barra de HP. Cada componente é um `ScoreItem` (`pontos`, `motivo`, `fonte`) — a tela "por que essa nota" lista esses itens. Os pesos refletem a metodologia do autor (viés naturalista) e são documentados de forma transparente.
- **UI:** profissional e organizada, com detalhes em pixel art (fonte, ícones, barra de HP, ícones de alimentos dos produtores). **Design system v0 aprovado — ver `docs/design-system.md`** (tokens em `app/src/theme/tokens.ts`); o autor quer telas limpas, sem redundância, com os fatos antes das lacunas.
- **Foto do rótulo:** antecipada para a fase 4 (13/11/2026), porque a cobertura das bases abertas no Brasil é baixa. Modelo inspirado na Yuka: base própria que cresce com cada foto. **OCR gratuito no aparelho** (sem custo de API): módulo Expo local `app/modules/leitor-rotulo` (Swift + Apple Vision, pt-BR, devolve cada linha com a posição — necessária para remontar a tabela, que o Vision lê por coluna). As fotos não saem do celular; só o texto vai para a API. Android ainda sem o módulo (o botão não aparece lá). Foco: alimentos.
- **Git:** uma branch por fase, PR via `gh`, `/code-review` antes do merge.

## Roadmap

0. Fundação (monorepo, API com /health, app com abas) — feito
1. Produtos + motor de nota de alimentos (Open Food Facts, cache, testes) — feito (branch `fase-1`)
2. Scanner + tela de resultado + design pixel art (primeiro build no iPhone) — feito (PR #4)
3. Cosméticos (Open Beauty Facts + lista curada) — feito (branch `fase-3`)
4. Foto do rótulo + base própria (antecipada; era a fase 8): quando o produto não está nas bases abertas ou vem sem ingredientes/tabela, o usuário fotografa a lista de ingredientes e a tabela nutricional; o OCR roda **no aparelho** (Apple Vision), a API extrai a lista e os valores por 100 g/ml, o mesmo motor calcula a nota e a leitura fica gravada no Postgres (`rotulos_lidos`) ligada ao código de barras (o próximo scan já acha) — feito (branch `fase-4`). A tabela é lida pela coluna (par mútuo nome↔valor); o OCR bruto de cada envio fica em `api/data/ocr/` em desenvolvimento (`OCR_DEBUG_DIR`).
5. Alternativas — feito (branch `fase-5`): `GET /produtos/:barcode/alternativas` busca no OFF/OBF os produtos da mesma categoria vendidos no Brasil, calcula a nota de cada um com o mesmo motor e devolve até 5 com nota completa ≥ referência + 5 (regras em `docs/metodologia-nota.md`, seção 7). A busca do OFF tem limite baixo (~10/min, responde 503): cache por categoria em `buscas_categoria` (7 dias, cópia antiga se a busca falhar). **Aquecer o cache dos produtos da demo** antes da apresentação.
6. Contas + log de exposição — feito (branch `fase-6`): e-mail + senha (argon2id, JWT de 30 dias, `JWT_SECRET` só no `api/.env`), excluir conta (LGPD). Histórico de scans no aparelho (expo-sqlite) que sincroniza com a conta (`POST /historico`). "Registrar consumo/uso" com 1 toque na tela do produto; a aba Histórico mostra o resumo de 7/30 dias (nota média, % ultraprocessados, "alto em", aditivos e ingredientes de atenção mais frequentes). Contaminantes no resumo ficam para depois.
7. Mapa de produtores + formulário de pedido — feito (branch `fase-7`): aba Mapa (react-native-maps/Apple Maps, pinos pixel por categoria, filtro, lista por distância calculada no aparelho com expo-location), detalhe do produtor (WhatsApp, Instagram, "como chegar"), formulário "Quero aparecer no mapa" (`POST /produtores/pedidos`, sem conta, 5/hora) e seção "Direto do produtor" na tela do produto (`GET /produtos/:barcode/produtores`, categoria do OFF → categoria de produtor). Fotos do produtor: arquivos em `api/data/fotos/` (fora do Git) listados no `produtores.local.json` (exigem `autorizacao.fotos`); a importação reduz e **apaga o EXIF** (GPS) com `sharp` e grava no Postgres (`fotos_produtor`, id = hash, servidas em `GET /produtores/fotos/:id` com cache eterno); galeria + tela cheia no detalhe. **Catálogo** opcional por produtor (`catalogo`: nome, descrição, preço e foto de cada item) em grade na seção "O que vende"; o produtor manda os itens pelo formulário/WhatsApp e o autor importa (produtor não tem login). Coleta, importação (`npm run produtores:importar`) e aprovação de pedidos (`npm run produtores:pedidos`) em `docs/produtores.md`. Android precisa de chave do Google Maps antes do APK.
7b. Conta de produtor (branch `fase-7b`): conta do app ligada a um produtor por código de convite (`npm run produtores:contas -- convite <id>`; só o hash no banco, 7 dias, uso único). Perfil → "Meu catálogo": preço (centavos + unidade de lista fechada) e remoção valem na hora; item novo e mudança de nome/descrição/foto viram proposta (`propostas_item`) que o autor aprova (`npm run produtores:itens`). Catálogo no banco (`itens_catalogo`); a importação só troca o catálogo de quem não tem conta. Fotos enviadas pelo app ficam privadas (`fotos_produtor.publica`) até a aprovação. Detalhes em `docs/produtores.md`, seção "Conta de produtor".
8. Entrega: deploy, estados de erro, APK, build release no iPhone

## Arquitetura

- App em camadas: telas (views) → hooks (view models) → serviços/repositórios (chamadas à API, SQLite) → tipos de domínio.
- API em camadas: rotas → serviços → repositórios; o **motor de análise** (nota, alertas, alternativas) fica em funções puras, isoladas de I/O, cobertas por testes.
- A API encapsula o Open Food Facts / Open Beauty Facts e faz cache dos produtos no Postgres.
- Chaves de serviços externos (OCR/LLM, se usados) ficam **somente na API**, nunca no app.
- Nada de lógica toda concentrada em um arquivo: manter módulos pequenos e coesos.

## Metodologia da nota (diretrizes)

**Alimentos: metodologia v1 aprovada e implementada — ver `docs/metodologia-nota.md`** (fonte de verdade dos pesos; o teste `api/src/modules/analise/calibracao.test.ts` trava as notas de produtos reais, então mudança de regra = atualizar o doc e esse teste juntos). Princípios:

- **Alimentos:** compor a partir de Nutri-Score, classificação NOVA (ultraprocessados — alinhada ao Guia Alimentar para a População Brasileira), rotulagem nutricional frontal da ANVISA (alto em açúcar adicionado, gordura saturada, sódio) e aditivos com alerta (referências EFSA/IARC).
- **Cosméticos: metodologia v1 aprovada — ver `docs/metodologia-cosmeticos.md`** (fonte de verdade da lista curada e dos pesos). Nota só pela lista de ingredientes INCI: grupos de ingredientes de atenção em três níveis (alto −25, moderado −10 até −40, baixo −3 até −15), cada um com motivo e fonte; escolhas do viés do autor são declaradas como tal.
- Toda penalidade exibida ao usuário deve ter a fonte associada. Linguagem neutra e baseada em evidência — sem acusar marcas.
- Tratar cadastros incompletos com honestidade: indicar quando faltam dados em vez de inventar nota.

## Produtores rurais (dados pessoais)

- Publicar nome, contato e localização do produtor.
- Permitir localização aproximada ou ponto de venda (feira) em vez do endereço residencial.
- O app precisa de uma política de privacidade (câmera, localização, dados de produtores).

## Ambiente do desenvolvedor

- MacBook Air M4, iPhone 13 mini.
- Demo no iPhone via **build release local** com conta Apple gratuita (`npx expo run:ios --configuration Release --device`) — a instalação expira em 7 dias; reinstalar perto da apresentação.
- APK Android via EAS Build para distribuição.

## Cronograma

- **Semana 1 (10–16/11):** setup do repositório, API com motor de nota de alimentos + testes, Postgres via Docker, app com scanner e tela de resultado integrados.
- **Semana 2 (17–23/11):** cosméticos (lista curada + análise) — adiantado; foto do rótulo + base própria, alternativas, API e tela do mapa de produtores (visitas presenciais), histórico local.
- **Semana 3 (24–30/11):** estados de carregamento/erro, polimento visual, deploy, APK, build no iPhone, ensaio da demo.

## Decisões pendentes

- Provedor de nuvem para a API e o banco.
- Foto do rótulo no Android (ML Kit): decidir se entra antes do APK.
- **Contribuir com o Open Food Facts** (o autor quer, para depois): opt-in por produto na tela da foto, enviando fotos + leitura; exige conta do app no OFF (criada pelo autor, credenciais só em `api/.env`) e testes no servidor de staging do OFF.
- Conferir no texto oficial as referências marcadas **[a confirmar]** em `docs/metodologia-cosmeticos.md`.
