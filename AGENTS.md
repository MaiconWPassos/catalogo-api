# Instruções para agentes

Estas regras valem para qualquer agente de IA que altere este repositório.

## Cobertura de 100%

Antes de encerrar qualquer alteração de código, rode `npm test` e só conclua se statements, branches, functions e lines estiverem em 100%. Se a cobertura cair, cubra o código novo ou o ramo descoberto. Não baixe o threshold em `vitest.config.mts`.

## DDD

As dependências apontam para o domínio:

- `src/domain/`: entidades, regras e portas. Sem Express, Prisma, Redis ou PASETO.
- `src/application/`: casos de uso. Falam só com portas do domínio ou da aplicação.
- `src/infrastructure/`: implementa as portas (Prisma, Redis, hash, token).
- `src/presentation/`: HTTP, validação de entrada e documentação.
- `src/main/`: monta as dependências em `container.ts`.

```ts
// Evite: caso de uso importa Prisma
import { prisma } from "../../infrastructure/persistence/prisma";

// Prefira: caso de uso depende da porta
constructor(private readonly products: ProductRepository) {}
```

## Testes

- Coloque cada teste ao lado do módulo: `Product.ts` → `Product.test.ts`.
- `tests/` guarda só setup e helpers compartilhados.
- Cubra sucesso, erro de domínio e ramos novos (auth, cache, validação).
- Portas só com interface podem ficar no `exclude` de cobertura; implementação concreta precisa de teste.
