import { env } from "../../../infrastructure/config/env";

const errorSchema = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "string",
      example: "Produto não encontrado",
    },
  },
} as const;

const productSchema = {
  type: "object",
  required: ["id", "name", "description", "price", "createdAt", "updatedAt"],
  properties: {
    id: { type: "integer", example: 1 },
    name: { type: "string", example: "Teclado mecânico" },
    description: { type: "string", example: "Switch marrom, layout ABNT2" },
    price: { type: "number", example: 349.9 },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
} as const;

const cacheHeader = {
  description: "Origem da resposta: cache ou database",
  schema: {
    type: "string",
    enum: ["cache", "database"],
  },
} as const;

export function createOpenApiDocument() {
  return {
    openapi: "3.1.0",
    info: {
      title: "Cache-aside API",
      version: "1.0.0",
      description:
        "API de produtos com Postgres como fonte da verdade e Redis no padrão cache-aside. Leituras tentam o Redis primeiro; escritas persistem no banco e invalidam o cache.",
    },
    servers: [
      {
        url: `http://localhost:${env.port}`,
        description: "Ambiente local",
      },
    ],
    tags: [
      { name: "Health", description: "Saúde da aplicação e das dependências" },
      { name: "Products", description: "CRUD de produtos com cache-aside" },
    ],
    paths: {
      "/health": {
        get: {
          tags: ["Health"],
          summary: "Verifica a saúde da API",
          description: "Confirma se Postgres e Redis estão acessíveis.",
          operationId: "getHealth",
          responses: {
            "200": {
              description: "Dependências disponíveis",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Health" },
                },
              },
            },
            "500": {
              description: "Falha ao consultar Postgres ou Redis",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
      },
      "/products": {
        get: {
          tags: ["Products"],
          summary: "Lista produtos",
          description:
            "Retorna todos os produtos. Em cache hit a resposta vem do Redis; em cache miss, do Postgres.",
          operationId: "listProducts",
          responses: {
            "200": {
              description: "Lista de produtos",
              headers: {
                "X-Cache": cacheHeader,
              },
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/Product" },
                  },
                },
              },
            },
          },
        },
        post: {
          tags: ["Products"],
          summary: "Cria um produto",
          description:
            "Persiste o produto no Postgres e invalida o cache da listagem.",
          operationId: "createProduct",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateProduct" },
              },
            },
          },
          responses: {
            "201": {
              description: "Produto criado",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Product" },
                },
              },
            },
            "400": {
              description: "Payload inválido",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
      },
      "/products/{id}": {
        get: {
          tags: ["Products"],
          summary: "Busca um produto",
          description:
            "Retorna um produto pelo ID. Em cache hit a resposta vem do Redis; em cache miss, do Postgres.",
          operationId: "getProduct",
          parameters: [{ $ref: "#/components/parameters/ProductId" }],
          responses: {
            "200": {
              description: "Produto encontrado",
              headers: {
                "X-Cache": cacheHeader,
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Product" },
                },
              },
            },
            "400": {
              description: "ID inválido",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
            "404": {
              description: "Produto não encontrado",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
        put: {
          tags: ["Products"],
          summary: "Atualiza um produto",
          description:
            "Atualiza o produto no Postgres e invalida o cache do item e da listagem.",
          operationId: "updateProduct",
          parameters: [{ $ref: "#/components/parameters/ProductId" }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateProduct" },
              },
            },
          },
          responses: {
            "200": {
              description: "Produto atualizado",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Product" },
                },
              },
            },
            "400": {
              description: "Payload ou ID inválido",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
            "404": {
              description: "Produto não encontrado",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
        delete: {
          tags: ["Products"],
          summary: "Remove um produto",
          description:
            "Remove o produto do Postgres e invalida o cache do item e da listagem.",
          operationId: "deleteProduct",
          parameters: [{ $ref: "#/components/parameters/ProductId" }],
          responses: {
            "204": {
              description: "Produto removido",
            },
            "400": {
              description: "ID inválido",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
            "404": {
              description: "Produto não encontrado",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
      },
    },
    components: {
      parameters: {
        ProductId: {
          name: "id",
          in: "path",
          required: true,
          description: "Identificador numérico do produto",
          schema: {
            type: "integer",
            minimum: 1,
            example: 1,
          },
        },
      },
      schemas: {
        Product: productSchema,
        CreateProduct: {
          type: "object",
          required: ["name", "price"],
          properties: {
            name: { type: "string", minLength: 1, example: "Headset" },
            description: { type: "string", example: "Áudio 7.1" },
            price: { type: "number", minimum: 0, example: 299.9 },
          },
        },
        UpdateProduct: {
          type: "object",
          minProperties: 1,
          properties: {
            name: { type: "string", minLength: 1, example: "Headset gamer" },
            description: { type: "string", example: "Áudio 7.1 com microfone" },
            price: { type: "number", minimum: 0, example: 319.9 },
          },
        },
        Health: {
          type: "object",
          required: ["status", "postgres", "redis"],
          properties: {
            status: { type: "string", example: "ok" },
            postgres: { type: "string", example: "up" },
            redis: { type: "string", example: "up" },
          },
        },
        Error: errorSchema,
      },
    },
  };
}
