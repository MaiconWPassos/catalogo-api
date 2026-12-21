# Cache-aside

API de produtos em Node.js, TypeScript e Express. O Postgres guarda o catálogo. O Redis guarda a leitura por `CACHE_TTL_SECONDS` e a sessão do administrador. Criar, alterar ou apagar produto exige login.

Este repositório é a implementação de referência do padrão **cache-aside** com as decisões que o código realmente aplica: invalidação na escrita, token PASETO `v4.local` com sessão revogável, histórico de edição e deploy no Kubernetes com migration antes das réplicas.

## Índice

- [O que esta API garante](#o-que-esta-api-garante)
- [Como o cache funciona](#como-o-cache-funciona)
- [Rodar localmente, sem cluster](#rodar-localmente-sem-cluster)
- [Usar a API](#usar-a-api)
- [Testes](#testes)
- [Organização do código](#organização-do-código)
- [Rodar no Kubernetes](#rodar-no-kubernetes)
- [CI/CD](#cicd)
- [Repositórios relacionados](#repositórios-relacionados)

## O que esta API garante

A leitura de produto consulta o Redis primeiro. Se a chave existe, a resposta sai com `X-Cache: cache`. Se não existe, a API lê o Postgres, grava o resultado no Redis e responde com `X-Cache: database`.

A escrita grava no Postgres e apaga as chaves afetadas. Criar um produto apaga `products:list`. Atualizar ou remover apaga `products:list` e `product:<id>`. A próxima leitura volta ao banco e reconstrói o cache.

O token sozinho não autoriza a escrita. O login emite um PASETO `v4.local` com `jti` e grava a sessão em `auth:session:<jti>`. Cada rota protegida descriptografa o token e confere se essa sessão ainda existe. O logout apaga a sessão, e o mesmo token passa a receber `401`.

A senha fica em `admin_users.password` como hash `scrypt`, com salt próprio. Cada `PUT /products/:id` grava em `product_edit_history` o estado anterior, o estado novo e o administrador que editou.

O domínio não importa Express, Prisma, Redis nem PASETO. Os casos de uso falam só com portas. `npm test` falha se a cobertura ficar abaixo de 100%.

## Como o cache funciona

```
Leitura:  API ─► Redis ─► encontrou? responde (X-Cache: cache)
                    └───► não encontrou? lê do Postgres, grava no Redis e responde (X-Cache: database)

Escrita:  API ─► grava no Postgres ─► apaga do Redis as chaves afetadas
```

- `products:list` guarda a lista e `product:<id>` guarda cada produto.
- Cada chave expira depois de `CACHE_TTL_SECONDS` (60 segundos por padrão). O TTL limita o tempo de uma chave esquecida. A escrita não espera esse prazo: ela apaga a chave na hora.

---

## Rodar localmente, sem cluster

Escolha uma das opções. Nenhuma precisa de Kubernetes.

| Opção | Quando usar | Precisa de |
| --- | --- | --- |
| [A. Tudo no Docker](#opção-a-tudo-no-docker) | Só quer ver a API funcionando | Docker |
| [B. API no Node](#opção-b-api-no-node) | Vai mexer no código | Docker e Node.js 22 ou mais novo |

As duas usam a porta 3000, então não rode as duas ao mesmo tempo.

### Opção A: tudo no Docker

```bash
docker compose up --build
```

Sobe o Postgres, o Redis e a API.

### Opção B: API no Node

1. Suba só o Postgres e o Redis:

   ```bash
   docker compose up -d postgres redis
   ```

2. Crie o arquivo de configuração. Os valores de exemplo já funcionam:

   ```bash
   cp .env.example .env
   ```

3. Instale as dependências:

   ```bash
   npm install
   ```

4. Inicie a API, que recarrega a cada mudança no código:

   ```bash
   npm run dev
   ```

### Conferir se funcionou

| Endereço | O que é |
| --- | --- |
| http://localhost:3000/docs | Documentação interativa, onde dá para testar as rotas |
| http://localhost:3000/health | Situação da API, do Postgres e do Redis |
| http://localhost:3000/openapi.json | Especificação OpenAPI |

Ao iniciar, a API aplica as migrations e, se as tabelas estiverem vazias, cadastra três produtos de exemplo e o administrador `admin` / `admin123`.

### Parar

```bash
docker compose down
```

Os dados são mantidos. Para apagá-los também, use `docker compose down -v`.

### Variáveis de ambiente

| Variável | Padrão | Função |
| --- | --- | --- |
| `PORT` | `3000` | Porta da API |
| `DATABASE_URL` | montada com as `POSTGRES_*` | Conexão com o Postgres. O Prisma também a usa nas migrations |
| `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | `localhost`, `5432`, `app`, `app`, `cache_aside` | Usadas pela API quando não há `DATABASE_URL` |
| `REDIS_URL` | `redis://localhost:6379` | Conexão com o Redis |
| `CACHE_TTL_SECONDS` | `60` | Tempo de vida do cache, em segundos |
| `PASETO_LOCAL_KEY` | chave local de 64 hex | Chave simétrica do PASETO `v4.local`. Em outros ambientes, gere uma chave própria |
| `TOKEN_TTL_SECONDS` | `3600` | Validade do token e da sessão no Redis, em segundos |

---

## Usar a API

| Método | Rota | Descrição | Sucesso |
| --- | --- | --- | --- |
| POST | `/auth/login` | Autentica um administrador | 200 |
| GET | `/auth/me` | Retorna o administrador autenticado | 200 |
| POST | `/auth/logout` | Encerra a sessão no Redis | 204 |
| GET | `/products` | Lista produtos, com cache | 200 |
| GET | `/products/:id` | Busca um produto, com cache | 200 |
| POST | `/products` | Cria um produto. Exige login | 201 |
| PUT | `/products/:id` | Atualiza os campos enviados. Exige login | 200 |
| GET | `/products/:id/history` | Lista o histórico de edição. Exige login | 200 |
| DELETE | `/products/:id` | Remove um produto. Exige login | 204 |
| GET | `/health` | Verifica o Postgres e o Redis | 200 |

A tabela `admin_users` guarda `login`, `username`, `password` (hash scrypt) e os timestamps. O login devolve um Bearer token PASETO `v4.local` e grava a sessão em `auth:session:<jti>`, com a mesma validade de `TOKEN_TTL_SECONDS`. A rota protegida exige o token e a sessão. Token ausente, token inválido ou sessão já encerrada retornam `401`.

Cada atualização grava um registro em `product_edit_history`, com o estado anterior, o estado novo e o administrador que editou.

Campos do produto:

| Campo | Regra |
| --- | --- |
| `name` | Obrigatório ao criar, até 120 caracteres |
| `description` | Opcional |
| `price` | Obrigatório ao criar, maior ou igual a zero |

Dados inválidos retornam `400`, falha de login ou token ausente retornam `401` e produto inexistente retorna `404`, no formato `{"error": "mensagem"}`.

### Ver o cache em ação

Rode duas vezes seguidas. O header `X-Cache` passa de `database` para `cache`:

```bash
curl -i http://localhost:3000/products
```

### Exemplos

Comandos para Bash. No Windows, use o Git Bash ou teste direto em `/docs`.

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"admin","password":"admin123"}' | jq -r .token)

# Criar
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Headset","description":"7.1","price":299.9}'

# Atualizar só o preço
curl -X PUT http://localhost:3000/products/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"price":319.9}'

# Histórico de edição
curl http://localhost:3000/products/1/history \
  -H "Authorization: Bearer $TOKEN"

# Remover
curl -X DELETE http://localhost:3000/products/1 \
  -H "Authorization: Bearer $TOKEN"
```

---

## Testes

Com o Postgres e o Redis no ar e as dependências instaladas:

```bash
npm test
```

| Comando | O que faz |
| --- | --- |
| `npm test` | Roda tudo e falha se a cobertura ficar abaixo de 100% |
| `npm run test:watch` | Roda de novo a cada mudança |
| `npm run test:regression` | Só cache-aside e rotas de produtos |
| `npm run typecheck` | Confere os tipos |

Os testes não tocam nos dados de desenvolvimento: usam o banco `cache_aside_test`, recriado a cada execução, e o database `1` do Redis. Cada teste fica ao lado do módulo que cobre, e `tests/` guarda só o ambiente compartilhado.

---

## Organização do código

O projeto segue DDD. As dependências apontam para o domínio, e cada camada tem um limite explícito:

```
src/
  domain/            # entidades, regras e portas
  application/       # casos de uso e cache-aside
  infrastructure/    # Prisma, Redis e configuração
  presentation/      # HTTP: rotas, controllers e documentação
  main/              # monta as dependências e inicia o servidor
prisma/              # modelo e migrations
k8s/                 # manifests do Kubernetes
```

O domínio não conhece Express, Prisma, Redis nem PASETO. Os casos de uso falam com as portas `ProductRepository`, `ProductCache`, `AdminUserRepository`, `PasswordHasher`, `TokenService` e `AuthSessionStore`, e a infraestrutura as implementa.

---

## Rodar no Kubernetes

A mesma API, agora com várias réplicas, balanceamento de carga e atualização automática.

### Visão geral

```
                        ┌──────────────── cluster ────────────────┐
                        │                              ┌─► API 1 ─┼─┐
http://api.localhost ───┼─► Gateway ─► Service "api" ──┼─► API 2 ─┼─┼─► Postgres e Redis
                        │                              └─► API n ─┼─┘   (fora do cluster)
                        └─────────────────────────────────────────┘
```

| | Local, sem cluster | No cluster |
| --- | --- | --- |
| Endereço | `http://localhost:3000` | `http://api.localhost` |
| Réplicas da API | 1 | 2 a 6, conforme a CPU |
| Migration e seed | A API faz ao iniciar | Um Job faz antes; o seed da API só confere se há produtos |
| Configuração | `.env` ou `docker-compose.yml` | ConfigMap e Secret |
| Postgres e Redis | Docker Compose | Os mesmos do Docker Compose |
| Atualização | Manual | Automática, a cada push na `main` |

Como os bancos são os mesmos, **os dados e o cache são compartilhados** entre os dois modos.

### O caminho de uma requisição

1. **Gateway:** recebe o acesso a `api.localhost`. É a entrada única do cluster, compartilhada com outras aplicações, e fica no repositório [cache-aside-infra-k8s](https://github.com/MaiconWPassos/cache-aside-infra-k8s).
2. **HTTPRoute** (`route.yaml`): diz ao Gateway que esse domínio pertence ao Service `api`.
3. **Service** (`api.yaml`): identifica as réplicas prontas pelo label `app: api`. As requisições são distribuídas entre elas.
4. **Pod da API:** consulta o Redis e, se preciso, o Postgres.
5. **Postgres e Redis:** ficam fora do cluster, como em produção. No Docker Desktop, os pods chegam a eles por `host.docker.internal`, que é a sua própria máquina.

### O que há em `k8s/`

| Arquivo | Função |
| --- | --- |
| `namespace.yaml` | Isola os recursos e, com o label `gateway-access`, permite publicar rotas |
| `configmap.yaml` | Configuração sem segredos, incluindo os endereços do Postgres e do Redis |
| `migrate-job.yaml` | Aplica as migrations e o seed |
| `api.yaml` | Deployment e Service da API |
| `route.yaml` | Domínio da API |
| `hpa.yaml` | Quantidade de réplicas |
| `pdb.yaml` | Proteção durante manutenções |
| `kustomization.yaml` | Junta tudo e define a versão da imagem |

Os Secrets `postgres-credentials` e `api-secrets` não estão na lista porque **não vão para o Git**. Eles são criados à mão no passo a passo abaixo.

### Como cada comportamento funciona

**Elasticidade.** O HPA (`hpa.yaml`) lê a CPU pelo metrics-server. Se a média passa de 70% do que cada pod reserva (100m), ele cria réplicas, até 6. Quando a carga cai, volta aos poucos para 2, depois de cerca de 5 minutos. O máximo é 6 porque cada réplica abre até 10 conexões e o Postgres aceita 100 por padrão.

**Saúde.** Cada pod passa por três verificações:

| Verificação | Rota | Se falhar |
| --- | --- | --- |
| Inicialização | `/` | Reinicia o pod se ele não abrir em 60 segundos |
| Pronto para receber tráfego | `/health` | Sai do balanceamento, sem reiniciar |
| Vivo | `/` | Reinicia o pod |

A última não usa `/health` de propósito: reiniciar a API não conserta um banco fora do ar.

**Atualização gradual.** O Kubernetes sobe um pod novo, espera ficar pronto e só então remove um antigo. O pod que sai aguarda 10 segundos antes de encerrar, para o tráfego ser desviado.

**Migration única.** Se várias réplicas fizessem o seed ao mesmo tempo em um banco vazio, os produtos poderiam ser duplicados. Por isso um Job faz isso antes de a API subir. A ordem é garantida pelo Argo CD.

### Passo a passo

**Pré-requisitos no cluster:** Argo CD e metrics-server. O [guia do cache-aside-infra-k8s](https://github.com/MaiconWPassos/cache-aside-infra-k8s#instalar-em-um-cluster-novo) mostra como instalá-los.

1. Suba o Postgres e o Redis:

   ```bash
   docker compose up -d postgres redis
   ```

2. Crie o namespace e os Secrets. Os valores do banco precisam ser os mesmos do Postgres:

   ```bash
   kubectl apply -f k8s/namespace.yaml
   kubectl -n cache-aside create secret generic postgres-credentials --from-literal=POSTGRES_USER=app --from-literal=POSTGRES_PASSWORD=app --from-literal=POSTGRES_DB=cache_aside
   kubectl -n cache-aside create secret generic api-secrets --from-literal=PASETO_LOCAL_KEY=d8eb9958256949facb241084e5102c1cb77b53baf97a65f3ea3cc983f3ff1a08
   ```

   `app` e a chave PASETO de exemplo servem só para o ambiente local. Em outros, use uma senha forte, com caracteres seguros para URL, e uma chave PASETO própria de 64 caracteres hexadecimais.

3. Na pasta do repositório [cache-aside-infra-k8s](https://github.com/MaiconWPassos/cache-aside-infra-k8s), crie o Gateway e as Applications:

   ```bash
   kubectl apply -f root.yaml
   ```

   A partir daqui, o Argo CD aplica `k8s/` sozinho. Não é preciso gerar a imagem: ela vem do registry do GitHub.

4. Confira:

   ```bash
   kubectl -n argocd get applications
   kubectl -n cache-aside get pods,hpa
   curl http://api.localhost/health
   ```

A documentação interativa fica em http://api.localhost/docs.

### Alterar a configuração

- **ConfigMap e demais arquivos de `k8s/`:** edite, faça commit e push. O Argo CD aplica em alguns minutos. Mudanças feitas direto no cluster são desfeitas.
- **Secret:** altere com `kubectl`, já que ele não está no Git.

Os pods só leem o ConfigMap e o Secret ao iniciar. Depois de mudar um deles, reinicie a API:

```bash
kubectl -n cache-aside rollout restart deployment api
```

### Problemas comuns

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| Pods da API reiniciando ou nunca prontos | Postgres ou Redis parados | `docker compose up -d postgres redis` |
| `CreateContainerConfigError` | Falta um Secret | Refaça o passo 2 |
| `api.localhost` retorna 404 | A rota ainda não foi criada | Veja se a Application `cache-aside` está `Synced` |
| `api.localhost` não conecta | Gateway fora do ar ou porta 80 ocupada | `kubectl -n gateway get gateway` |
| HPA mostra `<unknown>` | Métricas indisponíveis | Aguarde um ou dois minutos e confira `kubectl top nodes` |
| `ImagePullBackOff` | Imagem inexistente ou privada | Confira a execução do CI e a visibilidade do pacote |

Para investigar:

```bash
kubectl -n cache-aside logs deployment/api
kubectl -n cache-aside logs job/migrate
kubectl -n cache-aside describe pods -l app=api
```

---

## CI/CD

```
push na main ─► typecheck e testes ─► imagem no ghcr.io ─► nova tag em k8s/ ─► Argo CD atualiza o cluster
```

O workflow [`ci.yml`](.github/workflows/ci.yml) cuida de tudo até a nova tag:

1. **Testa** com um Postgres e um Redis temporários. Em pull requests, para aqui.
2. **Publica** a imagem em `ghcr.io/maiconwpassos/cache-aside-api`, com o commit como tag.
3. **Confere** se a imagem é pública, para o cluster conseguir baixá-la.
4. **Atualiza** a tag em `k8s/kustomization.yaml`, com um commit na `main`.

Se um teste falhar, nada é publicado e a versão atual continua no ar. Mudanças só em `k8s/` ou em arquivos `.md` não disparam o workflow na `main`.

- **Depois de um push:** rode `git pull` antes de continuar, por causa do commit automático.
- **Para voltar uma versão:** reverta o último commit "Publica imagem". As migrations não são desfeitas.

## Repositórios relacionados

| Repositório | O que guarda |
| --- | --- |
| **cache-aside-api** (este) | Código da API, CI e os manifests dela |
| [cache-aside-infra-k8s](https://github.com/MaiconWPassos/cache-aside-infra-k8s) | Gateway e Argo CD, compartilhados pelo cluster, e como [adicionar um serviço](https://github.com/MaiconWPassos/cache-aside-infra-k8s#adicionar-um-serviço) |
