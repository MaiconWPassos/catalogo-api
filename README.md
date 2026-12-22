# Catálogo de produtos — API

API do catálogo em Node.js, TypeScript e Express. O Postgres guarda o estoque. O Redis guarda a leitura por `CACHE_TTL_SECONDS` e a sessão do administrador. Criar, alterar ou apagar produto exige login.

A leitura tenta o Redis primeiro. A escrita grava no Postgres e apaga a chave. O token PASETO `v4.local` só autoriza a edição enquanto a sessão existir. Cada alteração entra no histórico.

O desenho do sistema está em [catalogo](https://github.com/MaiconWPassos/cache-aside-pattern). A interface está em [catalogo-web](https://github.com/MaiconWPassos/cache-aside-web).

## Índice

- [O que esta API garante](#o-que-esta-api-garante)
- [Como o cache funciona](#como-o-cache-funciona)
- [Rodar localmente](#rodar-localmente)
- [Usar a API](#usar-a-api)
- [Testes](#testes)
- [Organização do código](#organização-do-código)
- [CI](#ci)
- [Repositórios relacionados](#repositórios-relacionados)

## O que esta API garante

A leitura de produto consulta o Redis primeiro. Se a chave existe, a resposta sai com `X-Cache: cache`. Se não existe, a API lê o Postgres, grava o resultado no Redis e responde com `X-Cache: database`.

A escrita grava no Postgres e apaga as chaves afetadas. Criar um produto apaga `products:list`. Atualizar ou remover apaga `products:list` e `product:<id>`. A próxima leitura volta ao banco e reconstrói o cache.

O token sozinho não autoriza a escrita. O login emite um PASETO `v4.local` com `jti` e grava a sessão em `auth:session:<jti>`. Cada rota protegida descriptografa o token e confere se essa sessão ainda existe. O logout apaga a sessão, e o mesmo token passa a receber `401`.

A senha fica em `admin_users.password` como hash `scrypt`, com salt próprio. Cada `PUT /products/:id` grava em `product_edit_history` o estado anterior, o estado novo e o administrador que editou.

O domínio não importa Express, Prisma, Redis nem PASETO. Os casos de uso falam só com portas. `npm test` falha se a cobertura ficar abaixo de 100%.

## Como o cache funciona

```mermaid
flowchart TD
  leitura["GET /products ou /products/:id"] --> redis{"Redis tem a chave?"}
  redis -->|sim| cache["responde com X-Cache: cache"]
  redis -->|não| db["lê o Postgres"]
  db --> grava["grava no Redis com TTL"]
  grava --> database["responde com X-Cache: database"]

  escrita["POST, PUT ou DELETE"] --> pg["grava no Postgres"]
  pg --> del["apaga products:list e, se houver id, product:id"]
```

- `products:list` guarda a lista e `product:<id>` guarda cada produto.
- Cada chave expira depois de `CACHE_TTL_SECONDS` (60 segundos por padrão). O TTL limita o tempo de uma chave esquecida. A escrita não espera esse prazo: ela apaga a chave na hora.

---

## Rodar localmente

Escolha uma das opções.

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

```mermaid
flowchart TB
  presentation["presentation<br/>rotas, controllers, OpenAPI"]
  application["application<br/>casos de uso"]
  domain["domain<br/>Product, AdminUser, portas"]
  infrastructure["infrastructure<br/>Prisma, Redis, scrypt, PASETO"]
  main["main<br/>container e servidor"]

  presentation --> application
  application --> domain
  infrastructure --> domain
  infrastructure --> application
  main --> presentation
  main --> infrastructure
```

O projeto segue DDD. As dependências apontam para o domínio, e cada camada tem um limite explícito:

```
src/
  domain/            # entidades, regras e portas
  application/       # casos de uso e cache-aside
  infrastructure/    # Prisma, Redis e configuração
  presentation/      # HTTP: rotas, controllers e documentação
  main/              # monta as dependências e inicia o servidor
prisma/              # modelo e migrations
```

O domínio não conhece Express, Prisma, Redis nem PASETO. Os casos de uso falam com as portas `ProductRepository`, `ProductCache`, `AdminUserRepository`, `PasswordHasher`, `TokenService` e `AuthSessionStore`, e a infraestrutura as implementa.

---

## CI

```mermaid
flowchart LR
  push["push ou pull request"] --> test["typecheck e testes"]
  test --> image["imagem no GHCR, só na main"]
```

O workflow [`ci.yml`](.github/workflows/ci.yml):

1. **Testa** com um Postgres e um Redis temporários. Em pull requests, para aqui.
2. **Publica** a imagem em `ghcr.io/maiconwpassos/cache-aside-api`, com o commit como tag.

Se um teste falhar, nada é publicado. Mudanças só em arquivos `.md` não disparam o workflow na `main`.

## Repositórios relacionados

| Repositório | O que guarda |
| --- | --- |
| **catalogo-api** (este) | Código da API e CI |
| [catalogo](https://github.com/MaiconWPassos/cache-aside-pattern) | Desenho do sistema e decisões |
| [catalogo-web](https://github.com/MaiconWPassos/cache-aside-web) | Interface do catálogo |
