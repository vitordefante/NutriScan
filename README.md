# NutriScan

**Escaneie o código de barras de um alimento ou cosmético e entenda, em segundos, a qualidade do produto, o porquê da nota e o que existe de melhor por perto.**

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Testes](https://img.shields.io/badge/testes-402%20passando-2ea44f?logo=vitest&logoColor=white)

O NutriScan é um aplicativo mobile que analisa **alimentos e cosméticos** vendidos no Brasil a partir do código de barras. Ele dá uma nota de **0 a 100**, mostrada como uma barra de HP, explica **cada ponto descontado com a fonte** que justifica a regra, sugere **alternativas melhores da mesma categoria** e conecta o usuário a **produtores rurais locais**.

Quando o produto não está nas bases abertas, o usuário **fotografa o rótulo**: o texto é lido no próprio iPhone e a análise fica guardada para o próximo que escanear o mesmo código.

> Trabalho de Conclusão de Curso de Engenharia de Software (Católica SC), linha de Aplicações Mobile.

---

## Telas

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/imagens/01-resultado.png" alt="Resultado do produto com a nota em barra de HP" /><br /><sub><b>Resultado</b> · nota de 0 a 100 em barra de HP</sub></td>
    <td align="center" width="33%"><img src="docs/imagens/02-analise.png" alt="Detalhes da análise: tabela nutricional, lupa da ANVISA, NOVA e Nutri-Score" /><br /><sub><b>Análise</b> · lupa ANVISA, NOVA e Nutri-Score</sub></td>
    <td align="center" width="33%"><img src="docs/imagens/03-por-que.png" alt="Tela Por que essa nota, com cada desconto e sua fonte" /><br /><sub><b>Por que essa nota?</b> · cada desconto com a fonte</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/imagens/04-alternativas.png" alt="Alertas de aditivos e alternativas melhores da mesma categoria" /><br /><sub><b>Alternativas</b> · mesma categoria, nota maior</sub></td>
    <td align="center"><img src="docs/imagens/05-cosmetico.png" alt="Resultado de um cosmético analisado pela lista de ingredientes" /><br /><sub><b>Cosméticos</b> · análise da lista INCI</sub></td>
    <td align="center"><img src="docs/imagens/06-foto-rotulo.png" alt="Produto não encontrado, com o botão para fotografar o rótulo" /><br /><sub><b>Foto do rótulo</b> · quando o produto não está na base</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/imagens/07-mapa.png" alt="Mapa de produtores locais com filtro por categoria" /><br /><sub><b>Mapa</b> · produtores locais por categoria</sub></td>
    <td align="center"><img src="docs/imagens/08-produtor.png" alt="Detalhe de um produtor com contato e local de venda" /><br /><sub><b>Produtor</b> · contato, o que vende e onde comprar</sub></td>
    <td align="center"><img src="docs/imagens/09-historico.png" alt="Histórico de produtos escaneados" /><br /><sub><b>Histórico</b> · scans e log de consumo</sub></td>
  </tr>
</table>

<sub>Os produtores das capturas são fictícios (dados de exemplo).</sub>

---

## Funcionalidades

|                        |                                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scanner**            | Leitura de EAN-13, EAN-8 e UPC com a câmera, ou digitação do código.                                                                                        |
| **Nota de alimentos**  | Combina classificação **NOVA**, **Nutri-Score** (algoritmo de 2023), **rotulagem frontal da ANVISA** e **aditivos de atenção** (EFSA/IARC).                 |
| **Nota de cosméticos** | Lista curada de ingredientes de atenção em três níveis, a partir da lista **INCI**.                                                                         |
| **Transparência**      | A tela "Por que essa nota?" lista cada desconto com motivo e fonte. Dados faltando geram **nota parcial** (um teto), nunca uma nota inventada.              |
| **Alternativas**       | Até 5 produtos da mesma categoria vendidos no Brasil, com nota pelo menos 5 pontos maior.                                                                   |
| **Foto do rótulo**     | OCR **no aparelho** (Apple Vision, sem custo e sem enviar a foto). A API extrai ingredientes e tabela nutricional e guarda a leitura numa **base própria**. |
| **Produtores locais**  | Mapa com filtro por categoria, distância, WhatsApp, Instagram, rota, fotos e catálogo. Formulário "Quero aparecer no mapa" com aprovação.                   |
| **Conta de produtor**  | Um produtor ligado por convite atualiza preços do próprio catálogo; itens novos passam por aprovação.                                                       |
| **Conta e histórico**  | E-mail e senha, histórico de scans sincronizado e log de consumo com resumo de 7/30 dias. Exclusão de conta (LGPD).                                         |

---

## Como a nota funciona

Todo alimento começa com **100 HP**. Cada problema encontrado causa um "dano", e a nota exibida é exatamente **100 + a soma dos itens**, limitada a 0–100. Não há ajuste escondido.

| Componente                          | Pontos                                  | Fonte                                                 |
| ----------------------------------- | --------------------------------------- | ----------------------------------------------------- |
| Processamento (NOVA)                | 1: 0 · 2: −5 · 3: −15 · **4: −45**      | Guia Alimentar para a População Brasileira (MS, 2014) |
| Qualidade nutricional (Nutri-Score) | A: 0 · B: −5 · C: −12 · D: −22 · E: −32 | Santé publique France (2023)                          |
| Rotulagem frontal (lupa)            | −10 por "alto em"                       | ANVISA, RDC 429/2020 e IN 75/2020                     |
| Aditivos de atenção                 | −8 / −4 / −1 por grupo, limite −20      | EFSA, IARC                                            |
| Orgânico                            | +5                                      | Lei 10.831/2003                                       |

Os critérios vêm de fontes oficiais; os **pesos** refletem a metodologia do autor, com viés naturalista declarado: um ultraprocessado nunca passa de "Regular", porque o Guia Alimentar recomenda **evitar** esses produtos. Um teste de calibração trava as notas de 24 produtos reais, para que nenhuma mudança de regra altere uma nota sem revisão.

📄 Metodologia completa: [alimentos](docs/metodologia-nota.md) · [cosméticos](docs/metodologia-cosmeticos.md)

---

## Arquitetura

```mermaid
flowchart LR
  subgraph App["App (Expo / React Native)"]
    T[Telas] --> H[Hooks]
    H --> SV[Serviços HTTP]
    H --> L["lib: SQLite, sessão"]
    OCR["Módulo Swift<br/>Apple Vision"]
  end

  subgraph API["API (Fastify)"]
    R["Rotas + Zod"] --> S[Serviços]
    S --> RP["Repositórios<br/>(Drizzle)"]
    S --> M["Motor da nota<br/>(funções puras)"]
  end

  SV -->|HTTPS / JSON| R
  OCR -.->|só o texto| SV
  RP --> DB[(PostgreSQL)]
  S -->|cache| OFF["Open Food Facts<br/>Open Beauty Facts"]
```

- **Monorepo** com npm workspaces: app, API e um pacote só de **tipos compartilhados**, para que app e API concordem sobre o formato dos dados em tempo de compilação.
- **Motor da nota em funções puras**, sem acesso a banco ou rede, coberto por testes.
- **Injeção de dependências:** `buildApp(deps)` recebe banco e clientes externos; os testes passam versões em memória e rodam em cerca de 1 segundo.
- **Cache no Postgres:** se o Open Food Facts cair, a API usa a cópia guardada e avisa que está desatualizada.

---

## Tecnologias

| Camada     | Tecnologias                                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **App**    | Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router, expo-camera, expo-sqlite, expo-secure-store, react-native-maps, expo-location, expo-image, react-native-svg, EAS Update |
| **OCR**    | Módulo Expo próprio em Swift com Apple Vision (`VNRecognizeTextRequest`, pt-BR)                                                                                                            |
| **API**    | Node.js, Fastify 5, Zod 4, Drizzle ORM, @fastify/jwt, argon2id, @fastify/rate-limit, sharp                                                                                                 |
| **Banco**  | PostgreSQL 17 (Docker em desenvolvimento, Neon em produção)                                                                                                                                |
| **Testes** | Vitest: 402 testes, incluindo calibração com produtos reais                                                                                                                                |
| **Deploy** | Docker multi-stage no Render, com deploy automático a cada push                                                                                                                            |

---

## Estrutura do repositório

```
NutriScan/
├── app/                      # @nutriscan/app: aplicativo Expo
│   ├── src/app/              #   telas (Expo Router: cada arquivo é uma rota)
│   ├── src/components/       #   componentes de interface
│   ├── src/hooks/            #   estado das telas
│   ├── src/services/         #   chamadas à API
│   ├── src/lib/              #   sessão, SQLite, sincronização
│   └── modules/leitor-rotulo/#   módulo nativo de OCR (Swift)
├── api/                      # @nutriscan/api: servidor Fastify
│   ├── src/modules/          #   um módulo por assunto (rotas, serviço, repositório)
│   │   ├── analise/          #     motor da nota de alimentos
│   │   ├── analise-cosmetico/#     motor da nota de cosméticos
│   │   ├── rotulo/           #     leitura do texto do OCR
│   │   └── alternativas/ …
│   ├── src/db/schema.ts      #   tabelas (Drizzle)
│   └── drizzle/              #   migrations SQL
├── packages/shared/          # @nutriscan/shared: tipos de domínio
├── docs/                     # metodologias, design system, produtores
├── Dockerfile                # imagem da API
└── docker-compose.yml        # Postgres para desenvolvimento
```

---

## Como rodar

**Pré-requisitos:** Node.js 26, Docker Desktop e, para o app, Xcode (iOS) ou Android Studio.

```bash
# 1. Dependências (app, API e tipos)
npm install

# 2. Banco de dados
cp api/.env.example api/.env   # preencha DATABASE_URL e JWT_SECRET
npm run db:up                  # sobe o Postgres no Docker
npm run db:migrate             # cria as tabelas

# 3. API em http://localhost:3333
npm run dev:api

# 4. App (em outro terminal)
cd app && npx expo run:ios     # primeira vez: compila o app nativo
npm run dev:app                # depois: só o Metro
```

Em desenvolvimento, o Metro repassa `/api/*` para a API local, então o celular só precisa alcançar o Metro.

| Comando                       | O que faz                                     |
| ----------------------------- | --------------------------------------------- |
| `npm test`                    | Testes da API (Vitest)                        |
| `npm run typecheck`           | Checagem de tipos em todos os pacotes         |
| `npm run format`              | Prettier                                      |
| `npm run produtores:importar` | Importa produtores de `api/data/*.local.json` |
| `npm run produtores:pedidos`  | Lista e aprova pedidos do formulário          |

---

## Privacidade

- **Fotos de rótulo não saem do celular:** o OCR roda no aparelho e só o texto vai para a API.
- **Senhas** são guardadas apenas como hash argon2id; o token de login fica no Keychain do iPhone.
- **Dados de produtores** ficam fora do repositório (que é público). As fotos têm os metadados EXIF, incluindo GPS, removidos na importação, e o produtor pode aparecer com localização aproximada ou pelo ponto de venda.
- **Exclusão de conta** apaga o histórico e os registros do usuário.

---

## Limitações conhecidas

- A cobertura das bases abertas no Brasil é baixa; a foto do rótulo existe para compensar isso.
- O OCR do rótulo está disponível só no iOS por enquanto.
- A nota de cosméticos considera a presença de ingredientes, não a concentração (a lista INCI não informa quantidades).

---

## Créditos

- Dados de produtos: [Open Food Facts](https://world.openfoodfacts.org) e [Open Beauty Facts](https://world.openbeautyfacts.org), sob a licença ODbL. Fotos de produtos: colaboradores do Open Food Facts (CC BY-SA).
- Referências da metodologia: Guia Alimentar para a População Brasileira, classificação NOVA (Monteiro et al.), Nutri-Score, ANVISA, EFSA, IARC e SCCS. Lista completa nas metodologias em [`docs/`](docs/).

Desenvolvido por [@vitordefante](https://github.com/vitordefante).
