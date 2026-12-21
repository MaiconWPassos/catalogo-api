# Cache-aside

API básica em Node.js, TypeScript e Express com Postgres como fonte da verdade e Redis no padrão **cache-aside**. O acesso ao Postgres é feito com Prisma.

## Como funciona

1. A leitura tenta o Redis primeiro.
2. Em caso de *cache miss*, a API consulta o Postgres via Prisma e grava o resultado no Redis com TTL.
3. Escritas (criar, atualizar, excluir) persistem no Postgres e invalidam as chaves afetadas.

O header `X-Cache` indica se a resposta veio de `cache` ou `database`.

## Arquitetura DDD

```
src/
  domain/            # entidades, regras e portas
  application/       # casos de uso e cache-aside
  infrastructure/    # Prisma, Redis e adapters
  presentation/      # HTTP, rotas, controllers e docs
  main/              # composition root
prisma/
  schema.prisma      # modelo e migrations
  generated/         # client gerado pelo Prisma (não versionado)
```

O domínio não depende de Express, Prisma ou Redis. Os casos de uso orquestram o cache-aside usando as portas `ProductRepository` e `ProductCache`. A infraestrutura implementa essas portas, e a apresentação só traduz HTTP.

## Subir tudo com Docker

```bash
docker compose up --build
```

A API fica em `http://localhost:3000`.
A documentação interativa do Scalar fica em `http://localhost:3000/docs`.
O documento OpenAPI fica em `http://localhost:3000/openapi.json`.

Na subida, a API aplica as migrations do Prisma e faz o seed inicial se a tabela estiver vazia.

## Kubernetes

Os manifests ficam em `k8s/` (Kustomize). O Service distribui o tráfego entre as réplicas da API e o HPA mantém de 2 a 6 réplicas, com alvo de 70% de CPU. Migration e seed rodam em um Job, não em cada réplica.

O Postgres e o Redis ficam fora do cluster, como em produção. Localmente, são os do `docker-compose`, acessados por `host.docker.internal`. Os endereços ficam em `k8s/configmap.yaml` e as credenciais no Secret `postgres-credentials`.

Pré-requisitos: um cluster (ex.: Docker Desktop) e o metrics-server. No Docker Desktop, o metrics-server precisa do argumento `--kubelet-insecure-tls`.

```bash
docker compose up -d postgres redis
docker build -t cache-aside-api:1.0.0 .
kubectl apply -f k8s/namespace.yaml
kubectl -n cache-aside create secret generic postgres-credentials --from-literal=POSTGRES_USER=app --from-literal=POSTGRES_PASSWORD=app --from-literal=POSTGRES_DB=cache_aside
kubectl apply -k k8s
```

A API fica em `http://api.localhost`, pelo Gateway (ver abaixo). O Secret fica fora do Git; use uma senha forte fora do ambiente local, só com caracteres seguros para URL. Usuário, senha e banco do Secret precisam ser os mesmos do Postgres externo. Depois de mudar o Secret ou o ConfigMap, reinicie a API: `kubectl -n cache-aside rollout restart deployment api`.

Com `kubectl`, a API pode reiniciar uma vez na primeira subida, até a migration terminar. Com o Argo CD, a ordem é garantida por sync waves.

As novas versões são publicadas pelo CI (ver abaixo). Sem Argo CD, apague o Job antes de reaplicar: `kubectl -n cache-aside delete job migrate`.

```bash
kubectl -n cache-aside get pods,svc,hpa
```

### Argo CD

Envie o projeto para um repositório Git, ajuste `repoURL` em `argocd/application.yaml` e aplique:

```bash
kubectl apply -f argocd/envoy-gateway.yaml
kubectl apply -f argocd/gateway.yaml
kubectl apply -f argocd/application.yaml
```

### Gateway

O Gateway em `gateway/` é a entrada única do cluster e encaminha pelo domínio. Para publicar outra aplicação, adicione o label `gateway-access: "true"` ao namespace dela e crie um `HTTPRoute` como o de `k8s/route.yaml`. Instale o Envoy Gateway antes de aplicar `k8s/`, porque ele traz os CRDs das rotas.

A imagem vem do registry do GitHub, publicada pelo CI.

## CI/CD

O workflow `.github/workflows/ci.yml` roda typecheck e testes em pull requests e em pushes na `main`. Na `main`, se tudo passar, ele publica a imagem em `ghcr.io/maiconwpassos/cache-aside-pattern` com a tag do commit e atualiza `k8s/kustomization.yaml`. O Argo CD percebe a mudança e atualiza o cluster.

O workflow faz commits na `main`; rode `git pull` antes de continuar trabalhando. Para voltar a uma versão anterior, reverta o commit "Publica imagem".

## Desenvolvimento local

Suba só as dependências:

```bash
docker compose up postgres redis
```

Copie o ambiente e instale as dependências:

```bash
cp .env.example .env
npm install
npx prisma migrate deploy
npm run dev
```

## Testes

Cada teste fica ao lado do módulo que cobre. A pasta `tests/` guarda só o ambiente compartilhado: banco de teste, Redis, cliente HTTP e os mocks de `Request`, `Response` e casos de uso.

Os testes usam um banco Postgres separado (`cache_aside_test`) e o Redis no database `1`, para não misturar com os dados de desenvolvimento. O setup global cria esse banco e aplica as migrations do Prisma.

```bash
docker compose up postgres redis
npm test
```

O `npm test` também mede a cobertura e falha se ela ficar abaixo de 100%.

Para acompanhar só os testes regressivos do cache-aside e da API:

```bash
npm run test:regression
```

## Endpoints

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/docs` | Documentação interativa (Scalar) |
| GET | `/openapi.json` | Especificação OpenAPI |
| GET | `/health` | Saúde da API, Postgres e Redis |
| GET | `/products` | Lista produtos (cache-aside) |
| GET | `/products/:id` | Busca um produto (cache-aside) |
| POST | `/products` | Cria um produto |
| PUT | `/products/:id` | Atualiza um produto |
| DELETE | `/products/:id` | Remove um produto |

### Exemplos

```bash
curl http://localhost:3000/health
curl -i http://localhost:3000/products
curl -i http://localhost:3000/products/1

curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Headset\",\"description\":\"Áudio 7.1\",\"price\":299.9}"

curl -X PUT http://localhost:3000/products/1 \
  -H "Content-Type: application/json" \
  -d "{\"price\":319.9}"

curl -X DELETE http://localhost:3000/products/1
```

Na segunda chamada de `GET /products` ou `GET /products/:id`, o header `X-Cache` deve mudar de `database` para `cache`.
