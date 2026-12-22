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
      title: "Catálogo de produtos",
      version: "1.0.0",
      description:
        "API do catálogo de produtos. O Postgres guarda o estoque. O Redis acelera a leitura e guarda a sessão. Escritas exigem login de administrador.",
    },
    servers: [
      {
        url: `http://localhost:${env.port}`,
        description: "Ambiente local",
      },
    ],
    tags: [
      { name: "Health", description: "Saúde da aplicação e das dependências" },
      { name: "Auth", description: "Login de administradores com PASETO e Redis" },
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
      "/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Autentica um administrador",
          description:
            "Valida login e senha, emite um token PASETO v4.local criptografado e grava a sessão no Redis.",
          operationId: "loginAdmin",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Login" },
              },
            },
          },
          responses: {
            "200": {
              description: "Login realizado",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/LoginResponse" },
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
            "401": {
              description: "Credenciais inválidas",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
      },
      "/auth/me": {
        get: {
          tags: ["Auth"],
          summary: "Retorna o administrador autenticado",
          operationId: "getAuthenticatedAdmin",
          security: [{ bearerAuth: [] }],
          responses: {
            "200": {
              description: "Administrador autenticado",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/AdminUser" },
                },
              },
            },
            "401": {
              description: "Token ausente, inválido ou sessão expirada",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
      },
      "/auth/logout": {
        post: {
          tags: ["Auth"],
          summary: "Encerra a sessão",
          description: "Remove a sessão do Redis. O token deixa de ser aceito.",
          operationId: "logoutAdmin",
          security: [{ bearerAuth: [] }],
          responses: {
            "204": {
              description: "Sessão encerrada",
            },
            "401": {
              description: "Token ausente, inválido ou sessão expirada",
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
            "Sem parâmetros, retorna todos os produtos. Com q, page ou pageSize, filtra e pagina a partir da mesma lista em cache. Em cache hit a resposta vem do Redis; em cache miss, do Postgres.",
          operationId: "listProducts",
          parameters: [
            {
              name: "q",
              in: "query",
              required: false,
              schema: { type: "string" },
              description: "Busca no nome ou na descrição",
            },
            {
              name: "page",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              name: "pageSize",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 50, default: 8 },
            },
          ],
          responses: {
            "200": {
              description: "Lista de produtos, ou página filtrada quando há parâmetros",
              headers: {
                "X-Cache": cacheHeader,
              },
              content: {
                "application/json": {
                  schema: {
                    oneOf: [
                      {
                        type: "array",
                        items: { $ref: "#/components/schemas/Product" },
                      },
                      { $ref: "#/components/schemas/ProductPage" },
                    ],
                  },
                },
              },
            },
            "400": {
              description: "Parâmetro de busca ou paginação inválido",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                },
              },
            },
          },
        },
        post: {
          tags: ["Products"],
          summary: "Cria um produto",
          description:
            "Persiste o produto no Postgres e invalida o cache da listagem. Exige Bearer token de administrador.",
          operationId: "createProduct",
          security: [{ bearerAuth: [] }],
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
            "401": {
              description: "Não autenticado",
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
            "Atualiza o produto no Postgres, grava o histórico de edição com o administrador autenticado e invalida o cache do item e da listagem. Exige Bearer token de administrador.",
          operationId: "updateProduct",
          security: [{ bearerAuth: [] }],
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
            "401": {
              description: "Não autenticado",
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
            "Remove o produto do Postgres e invalida o cache do item e da listagem. Exige Bearer token de administrador.",
          operationId: "deleteProduct",
          security: [{ bearerAuth: [] }],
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
            "401": {
              description: "Não autenticado",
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
      "/products/{id}/history": {
        get: {
          tags: ["Products"],
          summary: "Lista o histórico de edição",
          description:
            "Retorna as edições do produto, com o estado anterior, o estado novo e o administrador que editou. Exige Bearer token.",
          operationId: "listProductEditHistory",
          security: [{ bearerAuth: [] }],
          parameters: [{ $ref: "#/components/parameters/ProductId" }],
          responses: {
            "200": {
              description: "Histórico de edição",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/ProductEditHistory" },
                  },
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
            "401": {
              description: "Não autenticado",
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
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "PASETO",
          description: "Token PASETO v4.local obtido em POST /auth/login",
        },
      },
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
        ProductPage: {
          type: "object",
          required: ["items", "page", "pageSize", "total", "totalPages"],
          properties: {
            items: {
              type: "array",
              items: { $ref: "#/components/schemas/Product" },
            },
            page: { type: "integer", example: 1 },
            pageSize: { type: "integer", example: 8 },
            total: { type: "integer", example: 12 },
            totalPages: { type: "integer", example: 2 },
          },
        },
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
        ProductSnapshot: {
          type: "object",
          required: ["name", "description", "price"],
          properties: {
            name: { type: "string", example: "Headset" },
            description: { type: "string", example: "Áudio 7.1" },
            price: { type: "number", example: 299.9 },
          },
        },
        ProductEditHistory: {
          type: "object",
          required: ["id", "productId", "previous", "next", "editedBy", "createdAt"],
          properties: {
            id: { type: "integer", example: 1 },
            productId: { type: "integer", example: 1 },
            previous: { $ref: "#/components/schemas/ProductSnapshot" },
            next: { $ref: "#/components/schemas/ProductSnapshot" },
            editedBy: {
              type: "object",
              required: ["id", "login", "username"],
              properties: {
                id: { type: "integer", example: 1 },
                login: { type: "string", example: "admin" },
                username: { type: "string", example: "Administrador" },
              },
            },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Login: {
          type: "object",
          required: ["login", "password"],
          properties: {
            login: { type: "string", example: "admin" },
            password: { type: "string", example: "admin123" },
          },
        },
        AdminUser: {
          type: "object",
          required: ["id", "login", "username", "createdAt", "updatedAt"],
          properties: {
            id: { type: "integer", example: 1 },
            login: { type: "string", example: "admin" },
            username: { type: "string", example: "Administrador" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        LoginResponse: {
          type: "object",
          required: ["token", "tokenType", "expiresIn", "user"],
          properties: {
            token: { type: "string", example: "v4.local.xxxxxxxx" },
            tokenType: { type: "string", example: "Bearer" },
            expiresIn: { type: "integer", example: 3600 },
            user: { $ref: "#/components/schemas/AdminUser" },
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
