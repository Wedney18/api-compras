const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'API de Compras',
    version: '1.0.0',
    description: 'API REST para cadastro de usuarios, consulta de produtos e realizacao de compras.'
  },
  servers: [{ url: 'http://localhost:3000', description: 'Servidor local' }],
  tags: [
    { name: 'Autenticacao' },
    { name: 'Produtos' },
    { name: 'Compras' },
    { name: 'Saude' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      Credentials: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 }
        }
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          price: { type: 'number', format: 'double' },
          stock: { type: 'integer' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      },
      PurchaseItemInput: {
        type: 'object',
        required: ['productId', 'quantity'],
        properties: {
          productId: { type: 'string' },
          quantity: { type: 'integer', minimum: 1 }
        }
      },
      Purchase: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          items: { type: 'array', items: { type: 'object' } },
          total: { type: 'number', format: 'double' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      }
    }
  },
  paths: {
    '/health': {
      get: {
        tags: ['Saude'],
        summary: 'Verifica a saude da API',
        responses: {
          200: { description: 'API operacional' },
          503: { description: 'API indisponivel' }
        }
      }
    },
    '/api/auth/register': {
      post: {
        tags: ['Autenticacao'],
        summary: 'Cadastra usuario e retorna um token JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Usuario cadastrado' },
          400: { description: 'Dados invalidos' },
          409: { description: 'E-mail ja cadastrado' }
        }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticacao'],
        summary: 'Autentica usuario e retorna um token JWT',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Credentials' } } }
        },
        responses: {
          200: { description: 'Autenticacao realizada' },
          401: { description: 'Credenciais invalidas' }
        }
      }
    },
    '/api/products': {
      get: {
        tags: ['Produtos'],
        summary: 'Lista os produtos',
        responses: { 200: { description: 'Lista de produtos' } }
      }
    },
    '/api/products/{id}': {
      get: {
        tags: ['Produtos'],
        summary: 'Consulta um produto',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Produto encontrado' },
          404: { description: 'Produto nao encontrado' }
        }
      }
    },
    '/api/purchases': {
      get: {
        tags: ['Compras'],
        summary: 'Lista as compras do usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Lista de compras' },
          401: { description: 'Token ausente ou invalido' }
        }
      },
      post: {
        tags: ['Compras'],
        summary: 'Realiza uma compra',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['items'],
                properties: {
                  items: { type: 'array', minItems: 1, items: { $ref: '#/components/schemas/PurchaseItemInput' } }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Compra realizada' },
          400: { description: 'Itens invalidos' },
          401: { description: 'Token ausente ou invalido' },
          404: { description: 'Produto nao encontrado' }
        }
      }
    },
    '/api/purchases/{id}': {
      get: {
        tags: ['Compras'],
        summary: 'Consulta uma compra pertencente ao usuario autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Compra encontrada' },
          401: { description: 'Token ausente ou invalido' },
          404: { description: 'Compra nao encontrada' }
        }
      }
    }
  }
};

export default swaggerDocument;
