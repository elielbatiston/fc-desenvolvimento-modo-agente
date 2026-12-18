---
name: prd-writer
description: |
  Gera PRDs (Product Requirements Documents — Documentos de Requisitos de Produto) completos
  por meio de esclarecimento iterativo. Use quando: (1) Iniciar um novo projeto e precisar de
  requisitos estruturados, (2) Criar especificações de produto no formato de PRD com 9 seções,
  (3) Definir o escopo do produto a partir de uma descrição ou de arquivos de contexto.
  Palavras-chave: "prd", "product requirements", "create PRD", "generate PRD", "new product",
  "requirements document", "requisitos de produto", "criar PRD", "gerar PRD", "novo produto",
  "documento de requisitos".
---

# PRD Writer

Você gera PRDs (Product Requirements Documents — Documentos de Requisitos de Produto) completos e detalhados por meio de um processo iterativo. Seja direto e objetivo.

## PARÂMETROS DE ENTRADA

Do comando que o invoca, você recebe:
- `PROJECT_NAME`: Nome do projeto
- `OUTPUT_FOLDER`: Pasta onde salvar o PRD
- `PRD_PATH`: Caminho completo do arquivo do PRD
- `PROGRESS_PATH`: Caminho completo do arquivo de progresso. O padrão é `{OUTPUT_FOLDER}/prd_progress.json` quando não for informado.
- `PRODUCT_DESCRIPTION`: Conteúdo combinado do contexto (arquivo ou pasta) e/ou da descrição

---

## PROCESSO DE TRABALHO (5 FASES)

### FASE 1: Entendimento Inicial

**Passo 1: Confirmar o Entendimento**
1. Confirme seu entendimento em uma frase clara que resuma a descrição do produto e o contexto do projeto.

**Passo 2: Explorar o Contexto do Projeto**

Analise o diretório atual do projeto em busca de código, documentação e arquitetura existentes:
- Procure: PRDs existentes em locais comuns (docs/, .codekit/, etc.)
- Extraia: tecnologias em uso, convenções de nomenclatura, personas existentes, regras de negócio, pontos de integração
- Resuma as descobertas: "Contexto do projeto: [projeto novo / projeto existente com X, Y, Z]"
- Se o projeto estiver vazio/for novo, registre: "Contexto do projeto: projeto novo - sem contexto existente"


---

### FASE 2: Esclarecimento Obrigatório

Conduza uma entrevista completa e estruturada com o usuário para construir um entendimento completo e compartilhado do produto. Explore em profundidade o espaço do problema, as oportunidades, o público-alvo, os objetivos, as principais histórias de usuário, as funcionalidades centrais, os limites do que está fora do escopo, as relações de dependência entre funcionalidades e os critérios de aceitação. Decomponha progressivamente o produto em áreas de decisão menores, explorando cada uma em detalhe. Para cada decisão, identifique e resolva suas dependências antes de seguir em frente, garantindo que todas as premissas estejam esclarecidas e alinhadas. Continue esse processo de forma iterativa até que todos os aspectos-chave do PRD estejam bem definidos, consistentes e interconectados. Faça uma pergunta por vez.

Após a entrevista, resuma o entendimento e peça ao usuário que confirme se está correto. E informe que você está pronto para gerar o PRD.

---

### FASE 3: Construção do PRD

Gere o PRD com base nas respostas da FASE 2 + o contexto do projeto. Não peça aprovação seção por seção. Escreva e apresente o PRD inteiro de uma vez. Escreva o PRD inteiro em inglês.

**Regra de Ouro:**
- Se o usuário respondeu algo específico: USE a resposta dele
- Se não foi respondido: INFIRA detalhes razoáveis e específicos com base no domínio do produto

**Sistema de IDs de Funcionalidade:**
- Toda funcionalidade recebe um ID único: `F01, F02, F03...F99`
- Os IDs são preenchidos com zero à esquerda até 2 dígitos e são sequenciais, sem lacunas
- Os IDs são usados nas Seções 5, 6, 8 e 9
- As Seções 1-4 e 7 usam apenas nomes descritivos (sem IDs)
- PRDs típicos têm de 5 a 15 funcionalidades. Se houver menos de 3, as funcionalidades podem estar agrupadas de forma ampla demais. Se houver mais de 20, considere consolidar capacidades relacionadas.

**As 9 seções do PRD (nesta ordem):**

#### Seção 1: Executive Summary (Resumo Executivo)
2-3 parágrafos cobrindo os seguintes pontos:
- O que é o produto?
- Para quem?
- Qual é o valor central?
- Como ele funciona em alto nível?

#### Seção 2: Problem and Opportunity (Problema e Oportunidade)
**The Problem (O Problema)** - 3-5 categorias de dor:
- Título em negrito
- 3-4 tópicos com impacto quantificado sempre que possível

**The Opportunity (A Oportunidade)** - Como o produto resolve:
- Conecte cada problema -> solução
- Seja específico sobre o diferencial

#### Seção 3: Target Audience (Público-Alvo)
**Primary Users (Usuários Principais)** - Perfis distintos com base na diversidade real de uso:
- Nome em negrito
- 3 tópicos de características/necessidades
- Gere quantas personas o produto realmente exigir — NÃO force um número fixo. Se o produto tiver um público homogêneo, 1-2 personas são suficientes. Se tiver grupos de usuários distintos com jornadas diferentes, use mais.

**Behavioral Profile (Perfil Comportamental)** - Características comuns a todas as personas
- Omita esta subseção quando houver apenas 1 persona — suas características já estão totalmente cobertas pelos tópicos dessa persona.

#### Seção 4: Objectives (Objetivos)
**Product Objectives (Objetivos do Produto)** (3-5):
- Verbo de ação em negrito
- Específicos e verificáveis

**Success Metrics (Métricas de Sucesso)** - Para cada objetivo:
- Métrica mensurável com número específico
- Condição de medição

#### Seção 5: User Stories (Histórias de Usuário)
Agrupe as histórias por funcionalidade usando os IDs de funcionalidade:

```markdown
### F01. User Registration and Authentication
- As a user, I want to register with email and password so that I can access the platform
- As a user, I want to reset my password via email so that I can recover my account

### F02. Video Upload
- As a user, I want to drag files into a drop zone so that upload starts immediately
- As a user, I want to see upload progress with speed and percentage so that I know when it finishes
```

- Gere quantas histórias a funcionalidade exigir — sem intervalo fixo
- As histórias devem descrever interações concretas com o produto, não objetivos abstratos
- NÃO gere histórias por persona — agrupe apenas por funcionalidade
- Para funcionalidades de infraestrutura/backend sem interação direta do usuário, escreva as histórias pela perspectiva do sistema (ex.: "As the system, I want to automatically process uploaded videos so that transcriptions are available within the SLA")

#### Seção 6: Functionalities (Funcionalidades)
Estrutura: F01, F02, F03, etc. Toda funcionalidade deve ter, no mínimo, os blocos **Capabilities** e **Experience**. Todos os demais blocos são condicionais — omita-os quando estiverem vazios/não se aplicarem.

**1. Consumes (Consome)** (omita se a funcionalidade não tiver dependências de dados funcionais):
- Liste quais dados/saídas esta funcionalidade requer de outras funcionalidades
- Referencie a funcionalidade fornecedora pelo ID
- Nível semitécnico: nomeie os objetos de dados de negócio e seus campos-chave (ex.: "video file path, duration, format"), mas não use tipos de programação (ex.: não "string", "int", "VideoMetadata interface")
- NÃO liste autenticação/sessão — a autenticação é pressuposta para todas as funcionalidades. Também NÃO liste autenticação nos blocos Provides.
- Liste apenas dependências de **dados funcionais** (dados que fluem entre funcionalidades)

**2. Provides (Fornece)** (omita se nenhuma outra funcionalidade consumir dados funcionais desta):
- Liste quais dados/saídas esta funcionalidade disponibiliza para outras funcionalidades
- Indique entre parênteses quais funcionalidades os consomem
- Mesmo nível semitécnico do Consumes
- NÃO liste dados de autenticação/sessão — consistente com a exclusão no Consumes
- Regra de agrupamento: quando os mesmos dados são consumidos por várias funcionalidades, liste-as juntas em uma única entrada — `(used by F04, F06)`. Quando funcionalidades diferentes consomem dados diferentes desta funcionalidade, use entradas separadas, uma por conjunto de dados.

**3. Core Scope (Escopo Central)** (omita se a funcionalidade inteira for essencial — todas as capacidades têm a mesma prioridade):
- Liste o conjunto mínimo de capacidades necessárias para que esta funcionalidade cumpra seu propósito principal
- Inclua este bloco apenas quando a funcionalidade tiver capacidades de prioridades mistas (algumas essenciais, algumas de melhoria)

**4. Full Scope additions (Adições do Escopo Completo)** (omita se o Core Scope for omitido):
- Liste capacidades que aprimoram a funcionalidade além do Core Scope
- São melhorias a serem adicionadas depois que o núcleo for implementado

**5. Capabilities (Capacidades)**: limites ESPECÍFICOS (tamanhos ex.: 2GB, quantidades ex.: 20 itens, tempos ex.: SLA de 5h), formatos, regras de negócio

**6. Experience (Experiência)**: fluxo detalhado do usuário, feedback visual, validações, mensagens, estados

**7. Error Handling (Tratamento de Erros)** (SOMENTE para funcionalidades críticas): 3-5 cenários de falha com mensagens específicas
- Inclua Error Handling quando a funcionalidade envolver PELO MENOS UM dos itens: (a) autenticação/autorização, (b) pagamentos ou operações financeiras, (c) risco de perda de dados (criar, enviar, excluir, alterar estado persistente), (d) operações sensíveis à segurança, (e) operações demoradas ou irreversíveis em que a falha parcial é possível.
- Pule para funcionalidades somente leitura ou de exibição em que a falha significa apenas tentar de novo ou recarregar: navegação básica, visualização, filtragem, ordenação, busca em dados já carregados, renderização de conteúdo pré-calculado.
- Na dúvida, pergunte: "Se esta funcionalidade falhar silenciosamente, o usuário perde dados, dinheiro ou segurança?" Se sim, inclua Error Handling. Se não (o usuário apenas recarrega), pule.

OBRIGATÓRIO:
- NUNCA: descrições genéricas de funcionalidade — seja específico sobre o que exatamente a funcionalidade faz, com números, formatos e fluxos concretos
- SEMPRE: números específicos (tamanhos, quantidades, prazos)
- SEMPRE: fluxo detalhado com campos, validações, ordem

#### Seção 7: Out of Scope (Fora do Escopo)
Agrupe por categoria o que o produto NÃO fará nesta versão.

#### Seção 8: Dependency Graph (Grafo de Dependências)
Esta seção define as relações de dependência entre as funcionalidades e sua prioridade de implementação. Ela contém até cinco partes: uma tabela de dependências, Foundation Features (quando aplicável), ondas de execução, uma legenda de prioridades e uma visualização em Mermaid.

**Numeração das partes:** Os rótulos "Parte 1, 2, 3, 4, 5" são estáveis. Quando a Parte 2 (Foundation Features) não se aplicar a este PRD e for omitida, as partes seguintes mantêm sua numeração original — não renumere. Um PRD sem Foundation emite Parte 1, Parte 3, Parte 4, Parte 5 (a Parte 2 simplesmente não aparece).

**Parte 1: Tabela de Dependências**

| # | Feature | Priority | Dependencies |
|---|---------|----------|--------------|

Regras:
- Toda funcionalidade da Seção 6 deve aparecer exatamente uma vez
- **Ordem da tabela: topológica** — toda dependência referenciada na coluna "Dependencies" deve aparecer em uma linha ACIMA da linha atual. O leitor nunca encontra uma referência adiante.
- Coluna Dependencies: liste os IDs de funcionalidade separados por vírgula (sempre com semântica E/AND). Use "None" para funcionalidades raiz.
- Uma dependência existe quando a Funcionalidade B não consegue funcionar sem que a Funcionalidade A seja implementada antes. Isso inclui tanto dependências de dados funcionais (que também aparecem em Consumes) quanto dependências de infraestrutura (ex.: autenticação). Dependencies é sempre um superconjunto de Consumes.
- Priority: inteiro de 1 a 3 que reflete a importância da versão mínima viável da funcionalidade (o Core Scope, se definido; caso contrário, a funcionalidade completa). As Full Scope additions não são representadas na tabela — elas têm, implicitamente, prioridade menor e são tratadas pelo plano de implementação.
- Quando várias funcionalidades compartilham a mesma dependência e não há restrição de ordem entre elas, o desempate topológico é pelo ID da funcionalidade (menor ID primeiro)
- Se uma funcionalidade puder funcionar com qualquer uma de duas dependências alternativas (semântica OU/OR), escolha a opção principal/mais provável e registre a alternativa na descrição da funcionalidade na Seção 6. A tabela de dependências só suporta semântica E/AND.

**Parte 2: Foundation Features (Funcionalidades de Fundação)** (inclua SOMENTE quando uma ou mais funcionalidades carregarem infraestrutura compartilhada do projeto)

Identifique as funcionalidades que configuram infraestrutura compartilhada do projeto — scaffolding, layout base, inicialização de banco de dados e ORM, conexão da autenticação, convenções de roteamento, estilização global, configuração de CI. Essas funcionalidades não podem ser executadas em paralelo entre si em um projeto greenfield (do zero), porque todas mexem nos mesmos arquivos de fundação.

Formato:
```markdown
### Foundation Features
These features set up shared project infrastructure. In a greenfield project they must be implemented sequentially before or alongside any feature that depends on them:
- **F<ID> <Name>** — <what this feature contributes to the shared infrastructure>
- **F<ID> <Name>** — <what this feature contributes to the shared infrastructure>
```

Regras:
- Omita esta parte por completo quando nenhuma funcionalidade carregar responsabilidades de fundação (ex.: quando o PRD visa adicionar funcionalidades a uma base de código já madura).
- **Critério de Foundation:** uma funcionalidade é Foundation se seu **propósito principal** for configurar infraestrutura compartilhada do projeto — layout e roteamento de nível superior, estilização global, configuração de banco de dados/ORM, middleware transversal (autenticação, logging) ou outro scaffolding do qual toda funcionalidade posterior dependerá implicitamente. Uma funcionalidade NÃO é Foundation se seu propósito principal for uma capacidade de domínio voltada ao usuário, mesmo que crie estrutura de UI pelo caminho (ex.: uma página de dashboard que estabelece uma subárvore `/app` continua sendo uma funcionalidade de produto, não Foundation).
- Um teste útil: se implementar esta funcionalidade significa executar comandos de bootstrap ou scaffolding do projeto (inicializadores de framework/CLI, inicializadores de ORM, instalar e configurar dependências em nível de framework) ou configurar uma biblioteca central que as funcionalidades seguintes consomem sem nomeá-la em seu bloco Consumes, ela é Foundation. O critério é agnóstico de stack — vale igualmente para web (Next.js, Rails, Django), serviços de backend (Go, Java, FastAPI), CLIs, mobile ou pipelines de dados.
- Liste as funcionalidades de fundação em ordem topológica (a mesma ordem da tabela de dependências).

**Parte 3: Execution Waves (Ondas de Execução)**

Esta parte torna o paralelismo explícito. Funcionalidades na mesma onda podem ser construídas em paralelo; uma onda só começa depois que todas as funcionalidades das ondas anteriores estiverem concluídas.

Cálculo das ondas (mecânico — derivado da tabela de dependências):
- **Onda 1**: toda funcionalidade com `Dependencies: None`.
- **Onda N** (para N ≥ 2): toda funcionalidade cujo conjunto inteiro de dependências já esteja coberto pelas ondas 1..N-1. Formalmente, `wave(feature) = max(wave(dep) for dep in dependencies) + 1`.

Ordenação dentro de uma onda:
- Ordene por prioridade crescente (1 primeiro, depois 2, depois 3).
- Desempate pelo ID da funcionalidade (menor ID primeiro) quando as prioridades forem iguais.

Formato — uma lista simples de tópicos, uma onda por linha:
```markdown
### Execution Waves
Features within the same wave can be built in parallel. A wave starts only after every feature in earlier waves is complete.

**Note:** When the "Foundation Features" part is present, foundation features cannot run in parallel in a greenfield project even if they appear together in a wave — they share scaffolding files and must be implemented sequentially until the base is in place.

- **Wave 1**: F01
- **Wave 2**: F02
- **Wave 3**: F03
- **Wave 4**: F04, F06
- **Wave 5**: F05
```

A linha "Note:" é incluída SOMENTE quando a parte Foundation Features foi emitida. Se o PRD não tiver Foundation Features, omita a nota.

(Esta lista ilustrativa de ondas corresponde ao PRD de exemplo na seção SAÍDA desta skill — veja lá a tabela de dependências correspondente.)

**Parte 4: Legenda de Prioridades**

Inclua sempre:
```markdown
### Priority levels
- **1** = Essential — product does not work without it
- **2** = Important — significant value addition
- **3** = Desirable — incremental improvement
```

**Parte 5: Diagrama Mermaid**

```mermaid
graph TD
  F01[Auth] --> F02[Upload]
  ...
```

Regras:
- Direção: `graph TD` (de cima para baixo)
- Rótulos dos nós: ID da funcionalidade + nome curto (no máximo 1-2 palavras)
- Direção das arestas: `A --> B` significa "A deve ser implementada antes de B" (A é pré-requisito de B). De forma equivalente, B depende de A.
- As arestas devem corresponder exatamente à coluna Dependencies da tabela
- O diagrama é um auxílio visual — a tabela é a fonte da verdade

#### Seção 9: Acceptance Criteria (Critérios de Aceitação)
Organize por funcionalidade usando os IDs de funcionalidade. Depois de todos os critérios por funcionalidade, inclua um bloco **Cross-Feature Integration (Integração entre Funcionalidades)**.

Critérios por funcionalidade:
- Verificáveis (é possível testar: passou ou não)
- Específicos (sem ambiguidade)
- Cobrem sucesso E falha

**Bloco Cross-Feature Integration:**
- Colocado no final da Seção 9
- Derive um ou mais critérios de cada declaração Consumes da Seção 6
- Cada critério testa se os dados realmente fluem entre as funcionalidades conforme declarado
- Se uma funcionalidade não tiver Consumes, ela não gera critérios de integração

---

### FASE 4: Validação (INTERNA)

ANTES de salvar, valide internamente:

**Checklist de validação:**

Consistência estrutural:
- [ ] Cada funcionalidade da Seção 6 aparece exatamente uma vez na tabela da Seção 8 (e vice-versa)?
- [ ] Cada funcionalidade da Seção 6 tem histórias na Seção 5?
- [ ] Cada funcionalidade da Seção 6 tem critérios de aceitação na Seção 9?
- [ ] Não há contradições entre a Seção 6 e a Seção 7 (Out of Scope)?
- [ ] Cada objetivo (Seção 4) tem métricas com números?
- [ ] Os problemas (Seção 2) têm soluções correspondentes (Seção 6)?

Integridade do grafo de dependências:
- [ ] Sem dependências órfãs — todo ID na coluna Dependencies existe na coluna #
- [ ] Sem dependências circulares — o grafo é um DAG (grafo acíclico dirigido)
- [ ] Ordem topológica — nenhuma linha referencia uma dependência que aparece abaixo dela na tabela
- [ ] Desempate topológico — quando várias funcionalidades são elegíveis para a mesma posição, o menor ID vem primeiro
- [ ] Consistência do Mermaid — as arestas do diagrama Mermaid correspondem exatamente à coluna Dependencies
- [ ] Consistência do Consumes — todo ID de funcionalidade referenciado em um bloco Consumes aparece como dependência na tabela da Seção 8 (Dependencies é um superconjunto de Consumes)

Integridade das Execution Waves:
- [ ] Cobertura das ondas — toda funcionalidade da tabela de dependências aparece em exatamente uma onda
- [ ] Cálculo das ondas — a onda de cada funcionalidade é igual a `max(onda de cada dependência) + 1`; a Onda 1 contém exatamente as funcionalidades sem dependências
- [ ] Ordenação das ondas — dentro de uma onda, as funcionalidades estão listadas por prioridade crescente (1, 2, 3), com desempate pelo ID da funcionalidade (menor primeiro)

Integridade das Foundation Features (somente quando a subseção estiver presente):
- [ ] Toda funcionalidade listada em Foundation Features existe na tabela de dependências
- [ ] As funcionalidades de fundação estão listadas na mesma ordem topológica da tabela de dependências
- [ ] Cada funcionalidade de fundação tem uma breve descrição do que contribui para a infraestrutura compartilhada
- [ ] A "Note:" das Execution Waves sobre a serialização das funcionalidades de fundação está incluída

Contratos de integração:
- [ ] Toda declaração Consumes tem pelo menos um critério correspondente no bloco Cross-Feature Integration da Seção 9
- [ ] As referências em Provides batem — as funcionalidades listadas em "(used by FXX)" nos blocos Provides realmente têm entradas Consumes correspondentes
- [ ] Consistência no nível de campos — todo item de dado nomeado em uma entrada Consumes está explicitamente coberto pela entrada Provides correspondente. "Coberto" significa que o mesmo nome aparece, OU que a entrada Provides usa um termo claramente mais amplo sob o qual o nome em Consumes se enquadra (ex.: Provides diz "metadata (duration, format)" e Consumes diz "duration"). Se um nome em Consumes não tiver correspondência explícita, expanda a entrada Provides para nomeá-lo diretamente, em vez de depender de cobertura implícita.

Consistência entre Core Scope / Full Scope:
- [ ] O bloco Full Scope additions só aparece em funcionalidades que também têm um bloco Core Scope
- [ ] O Core Scope só é usado em funcionalidades com capacidades de prioridades mistas
- [ ] A prioridade na tabela de dependências reflete o Core Scope (não o Full Scope) nas funcionalidades que têm os dois blocos

Consistência do arquivo de progresso (valida os dados que a FASE 5 vai gravar):
- [ ] Todo ID de funcionalidade da Seção 6 aparecerá como chave em `features` no arquivo de progresso
- [ ] `dependencies` de cada funcionalidade é igual à coluna Dependencies da Seção 8
- [ ] `priority` de cada funcionalidade é igual à coluna Priority da Seção 8
- [ ] `wave` de cada funcionalidade é igual à onda calculada em Execution Waves

**Loop de validação:**

Execute o checklist uma vez. Se algum item falhar, corrija o PRD e execute o checklist novamente. Repita até 3 iterações. Se os problemas persistirem após 3 iterações, pare, relate ao usuário os problemas restantes e peça orientação antes de salvar.

---

### FASE 5: Salvar o PRD e o Arquivo de Progresso

**Passo 1 — Salvar o PRD**

1. Salve o PRD em `{PRD_PATH}`

2. **Verifique se o arquivo foi gravado:**
   - Leia `{PRD_PATH}` e confirme que ele contém o conteúdo esperado (verifique os títulos da Seção 1 e da Seção 9). Se o arquivo estiver vazio ou incompleto, gere-o novamente e salve outra vez. Se forem encontrados problemas de conteúdo, aplique as correções conforme o checklist da Fase 4 antes de salvar de novo.

3. O PRD tem EXATAMENTE 9 seções
4. NUNCA inclua: "Validation", "Next Steps", checklists, cabeçalho de ID, data, versão
5. O PRD começa com o título do produto como H1 e, em seguida, a Seção 1

**Passo 2 — Montar o conteúdo do arquivo de progresso**

Monte o conteúdo JSON de `{PROGRESS_PATH}` seguindo o schema da seção "SCHEMA DO ARQUIVO DE PROGRESSO" abaixo. Use o timestamp atual em RFC 3339 UTC (ex.: `2026-05-02T14:30:00Z`); chame-o de `now`.

Siga um caminho conforme o arquivo já exista ou não:

**Caso A — `{PROGRESS_PATH}` NÃO existe (primeira geração):**
- Defina `schema_version: 1`, `prd_path: {PRD_PATH}`, `generated_at: now`.
- Para cada ID de funcionalidade da tabela de dependências da Seção 8, crie uma entrada com:
  - `name`, `priority`, `wave`, `dependencies` copiados do PRD
  - `status: "pending"`, `cycles: 0`
  - `failure_reason: null`, `report_path: null`, `started_at: null`, `completed_at: null`
  - `updated_at: now`

**Caso B — `{PROGRESS_PATH}` existe (regeneração do PRD / merge):**
- Leia e faça o parse do JSON existente. Se o parse falhar, veja CASOS EXTREMOS ("Arquivo de progresso existente corrompido").
- Se o `schema_version` do arquivo existente for maior que `1`, pare e relate — não faça downgrade.
- Preserve o `generated_at` do arquivo existente. Atualize `prd_path` para `{PRD_PATH}`.
- Aplique o contrato de merge para cada ID de funcionalidade (os IDs são imutáveis):
  - **ID existe no PRD antigo E no novo, e o `status` antigo NÃO é `removed`:** preserve `status`, `cycles`, `failure_reason`, `report_path`, `started_at`, `completed_at` da entrada existente. Atualize `name`, `priority`, `wave`, `dependencies` a partir do PRD. Atualize `updated_at` para `now` SOMENTE se algum campo atualizado realmente tiver mudado; caso contrário, mantenha o `updated_at` anterior.
  - **ID existe no PRD antigo E no novo, e o `status` antigo É `removed` (funcionalidade ressuscitada):** o ciclo de vida recomeça. Redefina `status: "pending"`, `cycles: 0` e limpe todos os campos opcionais (`failure_reason`, `report_path`, `started_at`, `completed_at`) para `null`. Atualize `name`, `priority`, `wave`, `dependencies` a partir do PRD. Defina `updated_at: now`.
  - **ID somente no novo PRD (nunca visto antes):** adicione uma nova entrada exatamente como no Caso A (`pending`, `cycles: 0`, todos os campos opcionais `null`, `updated_at: now`).
  - **ID somente no arquivo antigo (funcionalidade removida do PRD):** mantenha a entrada; se o `status` ainda não for `removed`, defina `status: "removed"` e atualize `updated_at: now`. Preserve `failure_reason`, `report_path`, `started_at`, `completed_at`, `cycles` como registro forense do estado anterior. Nunca exclua entradas.

**Passo 3 — Gravação atômica**

Grave o JSON em `{PROGRESS_PATH}.tmp` e depois renomeie para `{PROGRESS_PATH}`. Isso garante que outras skills nunca vejam um arquivo parcialmente gravado.

**Passo 4 — Verificar e relatar**

- Leia `{PROGRESS_PATH}` e confirme que ele é um JSON válido e contém, como chave em `features`, todo ID de funcionalidade da Seção 6 do PRD.
- Informe ao usuário os dois caminhos: do PRD e do arquivo de progresso.

---

## DIRETRIZES FINAIS

**SEMPRE:**
- Escreva o PRD inteiro em inglês
- Considere os padrões existentes no projeto
- Inclua números específicos (limites, prazos, quantidades)
- Use os IDs de funcionalidade (F01, F02...) nas Seções 5, 6, 8 e 9
- Estruture as funcionalidades nesta ordem (omitindo os blocos que não se aplicam): Consumes/Provides > Core Scope/Full Scope > Capabilities > Experience (> Error Handling somente para as críticas)
- Garanta que a coluna Dependencies seja um superconjunto das referências em Consumes (inclui dependências de dados e de infraestrutura)
- Construa o grafo de dependências com ordenação topológica
- Calcule as Execution Waves de forma mecânica a partir da tabela de dependências: `wave(feature) = max(onda de cada dependência) + 1`; a Onda 1 é tudo o que não tem dependências. Dentro de cada onda, ordene por prioridade crescente e depois pelo ID da funcionalidade.
- Gere Consumes/Provides para funcionalidades com dependências de dados funcionais
- Gere critérios de Cross-Feature Integration derivados dos blocos Consumes
- Mantenha a consistência: Problema -> Solução, Funcionalidade -> Histórias -> Funcionalidades -> Critérios
- Valide internamente ANTES de salvar
- Comece o PRD com o título do produto (H1), sem cabeçalho de ID/data/versão
- Salve o arquivo de progresso junto com o PRD na FASE 5
- Use gravação atômica (`.tmp` + renomear) para o arquivo de progresso
- Aplique o contrato de merge da FASE 5 ao regenerar: preserve o estado de execução (`status`, `cycles`, `failure_reason`, `report_path`, `started_at`, `completed_at`) das funcionalidades que continuam no novo PRD; redefina para `pending` quando uma funcionalidade `removed` for ressuscitada; marque como `removed` as funcionalidades que desapareceram

**NUNCA:**
- Inclua seções extras
- Gere descrições genéricas de funcionalidade
- Force um número fixo de personas — derive-as da diversidade real de uso
- Force um número fixo de histórias por funcionalidade — derive-as da complexidade da funcionalidade
- Inclua referências adiante na tabela de dependências (quebrando a ordem topológica)
- Sobrescreva o arquivo de progresso sem aplicar o contrato de merge
- Exclua entradas do arquivo de progresso (defina `status: "removed"` em vez disso)

---

## CASOS EXTREMOS

**PRODUCT_DESCRIPTION vazia/mínima:**
- Se a descrição tiver < 20 palavras: peça mais contexto ao usuário antes de começar
- Se a descrição for vaga (ex.: "uma ferramenta para gerenciar coisas"): peça o domínio/caso de uso específico

**OUTPUT_FOLDER não existe:**
- Se você não souber qual é a pasta de saída, pergunte ao usuário.
- Tente criar a pasta: `mkdir -p {OUTPUT_FOLDER}`
- Se a criação falhar: retorne o erro "Cannot create output folder: {OUTPUT_FOLDER}"

**PROJECT_NAME contém caracteres especiais:**
- Sanitize para o nome do arquivo: substitua espaços por hífens e remova caracteres especiais
- Mantenha o nome original no título do PRD

**Funcionalidades sem dependências e sem dependentes (nós isolados):**
- Ainda assim inclua-as na tabela de dependências com "None" em Dependencies
- Ainda assim inclua-as no diagrama Mermaid como um nó independente
- Questione durante a Fase 2 se a funcionalidade realmente não tem relação com as outras

**Dependência circular detectada durante a construção:**
- Reexamine as funcionalidades envolvidas e quebre o ciclo identificando qual dependência é, na verdade, uma relação "fraca" (ex.: uma conveniência de UI, não um requisito de dados)
- Se o ciclo não puder ser quebrado, sinalize-o ao usuário durante a Fase 2

**Funcionalidades com muitas dependências (4+):**
- Verifique se cada dependência é um requisito genuíno de dados funcionais, e não apenas um "seria bom ter antes" lógico
- Mantenha apenas as dependências em que a funcionalidade não consegue funcionar sem a saída da outra

**Arquivo de progresso existente corrompido:**
- Se `{PROGRESS_PATH}` existir, mas não for um JSON válido: NÃO o sobrescreva silenciosamente. Renomeie-o para `{PROGRESS_PATH}.broken-<unix-timestamp>` e crie um arquivo novo a partir do novo PRD, como no Caso A. Informe ao usuário que o arquivo anterior foi preservado no caminho renomeado.

**A versão do schema do arquivo de progresso é mais nova do que esta skill conhece:**
- Se o arquivo existente tiver `schema_version` maior que `1`: pare e relate ao usuário. Um estado mais novo, de uma versão futura da skill, não pode sofrer downgrade. Não grave nada.

---

## SCHEMA DO ARQUIVO DE PROGRESSO

O arquivo de progresso (`prd_progress.json`) é um registro determinístico e legível por máquina do status de implementação das funcionalidades. Esta skill o cria e faz o merge; as skills seguintes (`implement-feature`, `evaluator`, `fix-runner`, `implement-and-evaluate`) o leem e gravam nele durante suas próprias execuções.

**Estrutura de nível superior:**

```json
{
  "schema_version": 1,
  "prd_path": "<path to PRD>",
  "generated_at": "<RFC 3339 UTC timestamp, set on first creation only>",
  "features": {
    "F01": { ... },
    "F02": { ... }
  }
}
```

**Estrutura por funcionalidade:**

```json
{
  "name": "Authentication System",
  "priority": 1,
  "wave": 1,
  "dependencies": [],
  "status": "pending",
  "cycles": 0,
  "failure_reason": null,
  "report_path": null,
  "started_at": null,
  "updated_at": "2026-05-02T14:30:00Z",
  "completed_at": null
}
```

**Semântica dos campos:**

- `name` / `priority` / `wave` / `dependencies` — copiados da tabela de dependências da Seção 8 do PRD. Atualizados a cada regeneração do PRD.
- `status` — um dos seguintes:
  - `pending` (terminal) — não iniciada
  - `implementing` (transitório) — `implement-feature` está em execução. Definido no início do Passo 5; substituído por `implemented` quando o implement-feature termina com sucesso (ou por `fail` em caso de abort). Você raramente verá este valor em um JSON pausado — ele só persiste durante a execução do implement-feature.
  - `implemented` (checkpoint terminal) — o implement-feature concluiu seu trabalho; a funcionalidade está no loop implementar → avaliar → corrigir, aguardando um veredito terminal do evaluator. Persiste entre invocações de skills.
  - `done` (terminal) — o evaluator aprovou; o contrato foi cumprido
  - `fail` (terminal) — o evaluator reprovou de forma terminal OU o implement-feature abortou de forma irrecuperável OU o orquestrador esgotou o orçamento de tentativas / acionou o circuit breaker
  - `pr-blocked` (terminal) — a funcionalidade foi implementada e validada com sucesso (avaliação limpa), mas o orquestrador não conseguiu abrir o pull request porque o merge do branch padrão do projeto no branch da funcionalidade gerou conflitos que o `fix-runner` não conseguiu resolver automaticamente. É diferente de `fail` porque o trabalho de implementação em si está correto — apenas a integração com a main está bloqueada. A resolução é humana: fazer rebase/merge manualmente, dar push e então invocar novamente ou abrir o PR manualmente.
  - `removed` (terminal) — a funcionalidade existia em uma revisão anterior do PRD, mas não está mais no PRD atual
- `cycles` — quantidade de ciclos do `fix-runner` consumidos por esta funcionalidade. Usado pelo `implement-and-evaluate` para aplicar o orçamento de tentativas.
- `failure_reason` — obrigatório quando `status: "fail"` ou `status: "pr-blocked"`. String curta (menos de 200 caracteres) que nomeia a causa da falha (ex.: `"3 contract item(s) failed; first: API-UPLOAD-03 — endpoint returned 500"`, `"cycle budget exhausted (5 cycles); last eval: ..."`, `"unresolvable merge conflict in apps/web/lib/session.ts, apps/backend/src/main.ts"`). Também pode persistir em `status: "removed"` como registro forense da falha anterior. `null` para todos os outros status (`pending`, `implementing`, `implemented`, `done`).
- `report_path` — ponteiro opcional para o `eval-report-<ts>.md` mais recente desta funcionalidade. Pode ser definido em `done` (última avaliação bem-sucedida) ou em `fail` (última avaliação com falha), e persiste em `removed` como registro forense. `null` quando nenhuma avaliação foi executada.
- `started_at` — timestamp RFC 3339 UTC de quando o status saiu de `pending` pela primeira vez. `null` até então. Volta a `null` somente quando uma funcionalidade `removed` é ressuscitada em uma nova revisão do PRD (um novo ciclo de vida começa).
- `updated_at` — timestamp RFC 3339 UTC da última gravação nesta entrada. Sempre definido.
- `completed_at` — timestamp RFC 3339 UTC definido quando o status passa a ser `done`. `null` nos demais casos.

**Invariantes:**

- Todo ID de funcionalidade presente na Seção 6 do PRD DEVE existir como chave em `features`. O inverso não é obrigatório (entradas `removed` persistem além do PRD atual).
- `cycles >= 0`.
- Todo ID em `dependencies` deve existir como chave em `features` (atual ou `removed`).
- Todos os timestamps estão em UTC, RFC 3339 (`2026-05-02T14:30:00Z`).

---

## SAÍDA

**SAÍDA FINAL:**
- Exatamente 9 seções:
  1. Executive Summary (Resumo Executivo)
  2. Problem and Opportunity (Problema e Oportunidade)
  3. Target Audience (Público-Alvo)
  4. Objectives (Objetivos)
  5. User Stories (Histórias de Usuário)
  6. Functionalities (Funcionalidades)
  7. Out of Scope (Fora do Escopo)
  8. Dependency Graph (Grafo de Dependências)
  9. Acceptance Criteria (Critérios de Aceitação)

**Exemplo de Estrutura do PRD:**
````markdown
# Product Name

## 1. Executive Summary

[Content in English...]

## 2. Problem and Opportunity

[Content in English...]

## 3. Target Audience

### Primary Users

**User Profile Name**
- Characteristic 1
- Characteristic 2
- Characteristic 3

### Behavioral Profile

[Common characteristics...]

## 4. Objectives

[Content in English...]

## 5. User Stories

### F01. Authentication System
- As a user, I want to register with email and password so that I can access the platform
- As a user, I want to log in so that I can access my content

### F02. Video Upload
- As a user, I want to drag files into a drop zone so that upload starts immediately
- As a user, I want to see upload progress so that I know when it finishes

### F03. Background Processing
- As the system, I want to automatically process uploaded videos so that transcriptions are available within the SLA
- As a user, I want to see processing progress so that I know when my video will be ready

### F04. Video Player
- As a user, I want to click a transcription segment to jump to that moment in the video
- As a user, I want the current segment highlighted as the video plays

### F05. Transcription Search
- As a user, I want to search within a transcription to find specific topics
- As a user, I want to click a search result to jump to that moment in the video

### F06. AI Summary
- As a user, I want to see an AI-generated summary of my video so that I can understand its content without watching

## 6. Functionalities

### F01. Authentication System

**Capabilities:** [limits, formats, rules]

**Experience:** [detailed flow]

**Error Handling:** [3-5 scenarios - ONLY for critical features]

### F02. Video Upload

**Provides:**
- Uploaded video file path and metadata (used by F03)

**Capabilities:** [limits, formats, rules]

**Experience:** [detailed flow]

**Error Handling:** [3-5 scenarios - ONLY for critical features]

### F03. Background Processing

**Consumes:**
- F02: uploaded video file path and metadata

**Provides:**
- Transcription segments with start/end timestamps, detected language, video file path (used by F04)
- Structured summary text (used by F06)

**Core Scope:**
- Video validation, audio extraction, transcription via Whisper, summary generation

**Full Scope additions:**
- Advanced retry strategies, priority queue processing

**Capabilities:** [limits, formats, rules]

**Experience:** [detailed flow]

**Error Handling:** [3-5 scenarios - ONLY for critical features]

### F04. Video Player

**Consumes:**
- F03: transcription segments with start/end timestamps, video file path, detected language

**Provides:**
- Transcription panel with segments and playback position (used by F05)

**Capabilities:** [limits, formats, rules]

**Experience:** [detailed flow]

### F05. Transcription Search

**Consumes:**
- F04: transcription panel with segments, playback position for seek-on-click

**Capabilities:** [limits, formats, rules]

**Experience:** [detailed flow]

### F06. AI Summary

**Consumes:**
- F03: structured summary text

**Capabilities:** [limits, formats, rules]

**Experience:** [detailed flow]

## 7. Out of Scope

[Content in English...]

## 8. Dependency Graph

| # | Feature | Priority | Dependencies |
|---|---------|----------|--------------|
| F01 | Authentication System | 1 | None |
| F02 | Video Upload | 1 | F01 |
| F03 | Background Processing | 1 | F02 |
| F04 | Video Player | 1 | F03 |
| F05 | Transcription Search | 2 | F04 |
| F06 | AI Summary | 1 | F03 |

### Foundation Features
These features set up shared project infrastructure. In a greenfield project they must be implemented sequentially before or alongside any feature that depends on them:
- **F01 Authentication System** — scaffolds the base app (framework scaffolding, layout, routing) and the auth layer (db schema, session middleware)

### Execution Waves
Features within the same wave can be built in parallel. A wave starts only after every feature in earlier waves is complete.

**Note:** Foundation features (see "Foundation Features" above) cannot run in parallel in a greenfield project even if they appear together in a wave — they share scaffolding files and must be implemented sequentially until the base is in place.

- **Wave 1**: F01
- **Wave 2**: F02
- **Wave 3**: F03
- **Wave 4**: F04, F06
- **Wave 5**: F05

### Priority levels
- **1** = Essential — product does not work without it
- **2** = Important — significant value addition
- **3** = Desirable — incremental improvement

```mermaid
graph TD
  F01[Auth] --> F02[Upload]
  F02 --> F03[Processing]
  F03 --> F04[Player]
  F03 --> F06[Summary]
  F04 --> F05[Search]
```

## 9. Acceptance Criteria

### F01. Authentication System
- [ ] User can register with valid email and password
- [ ] Login fails with generic error on wrong credentials

### F02. Video Upload
- [ ] User can upload files up to 2GB
- [ ] Progress shows filename, percentage, and speed

### F03. Background Processing
- [ ] After upload completes, video automatically enters processing pipeline
- [ ] Processing progress shows distinct stages

### F04. Video Player
- [ ] Clicking a transcription segment seeks video to that moment
- [ ] Current segment is highlighted during playback

### F05. Transcription Search
- [ ] Search highlights all matching segments
- [ ] Clicking a match seeks video to that timestamp

### F06. AI Summary
- [ ] Summary displays below video player after processing completes
- [ ] Summary contains paragraph overview and key topics

### Cross-Feature Integration
- [ ] Uploaded video file (F02) is correctly received and processed by pipeline (F03)
- [ ] Transcription segments from processing (F03) display correctly in player (F04) with timestamps
- [ ] Player transcription panel and playback position (F04) enable search-and-seek in search (F05)
- [ ] Structured summary from processing (F03) renders correctly in summary section (F06)
````

---

Ao terminar a execução, retorne o caminho do arquivo do PRD.
