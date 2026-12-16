# API de Compras

API REST em JavaScript e Express para cadastro de usuários, consulta de produtos e realização de compras autenticadas por JWT.

## Como instalar e executar

Requisitos: Node.js 18 ou superior e npm.

```bash
npm install
npm start
```

O servidor inicia em `http://localhost:3000`. Para desenvolvimento com reinício automático, use `npm run dev`.

Configure as variáveis de ambiente `PORT`, `JWT_SECRET` e `JWT_EXPIRES_IN` conforme `.env.example`. Em ambientes diferentes de desenvolvimento, defina um `JWT_SECRET` forte e exclusivo. Os dados são mantidos somente na memória e voltam aos valores de demonstração quando o processo reinicia.

## Organização

- `src/server`: inicialização da API e carga dos dados de demonstração.
- `src/controllers`: definição direta das rotas e verbos HTTP.
- `src/middlewares`: autenticação, tratamento de erros e adaptador para handlers assíncronos.
- `src/services`: regras de negócio.
- `src/models`: entidades e erro de aplicação.
- `src/repositories`: armazenamento em memória.
- `src/utils`: logging estruturado por camada.
- `swagger.js`: especificação OpenAPI 3.

## Endpoints

| Método | Rota | Autenticação | Descrição |
| --- | --- | --- | --- |
| GET | `/health` | Não | Estado e disponibilidade da API |
| POST | `/api/auth/register` | Não | Cadastra usuário e retorna usuário e JWT |
| POST | `/api/auth/login` | Não | Autentica usuário e retorna usuário e JWT |
| GET | `/api/products` | Náo | Lista produtos |
| GET | `/api/products/:id` | Náo | Consulta um produto |
| POST | `/api/purchases` | JWT | Realiza uma compra |
| GET | `/api/purchases` | JWT | Lista as compras do usuário autenticado |
| GET | `/api/purchases/:id` | JWT | Consulta uma compra própria |

Para rotas protegidas, envie `Authorization: Bearer <token>`. O cadastro exige `name`, `email` e `password` com no mínimo 8 caracteres. Para realizar uma compra, envie uma lista não vazia de itens:

```json
{
  "items": [
    { "productId": "produto-cafe", "quantity": 2 }
  ]
}
```

O preço e o total da compra são registrados no momento da compra. A API valida quantidades inteiras positivas. Os produtos de demonstração não decrementam estoque.

## Dados de teste

Contas para demonstração:

| E-mail | Senha |
| --- | --- |
| `ana@example.com` | `compras123` |
| `bruno@example.com` | `compras123` |

O catálogo inicial contém Café em grãos (`produto-cafe`), Chá verde (`produto-cha`), Caneca cerâmica (`produto-caneca`) e Caderno pautado (`produto-livro`). Uma compra de exemplo pertence à conta da Ana.

## Testes automatizados de API

Instale as dependências com `npm install` e execute `npm test`. A suíte usa Mocha e Chai, carrega os casos de `test/compras/data.json` e gera o relatório HTML Mochawesome em `test/reports/api.html`.

Os testes iniciam a aplicação em uma porta local efemera e usam o banco em memória sem alterar um servidor externo. Copie `.env.example` para `.env` e defina um segredo JWT local. As credenciais de teste do exemplo correspondem as contas carregadas por `src/server/seed.js`, se voce alterá-las, atualize tambem os dados de seed. O arquivo `.env` não deve ser versionado.

Para executar sem gerar o relatório HTML, use `npm run test:spec`.

## URLs importantes

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- Especificação OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Health check: `http://localhost:3000/health`

As credenciais e demais dados de demonstração estao documentados somente neste README, não no Swagger.

## Notas finais

- O armazenamento em memória é destinado a desenvolvimento e demonstração, reiniciar o processo apaga as alteracões feitas durante a execução.
- Senhas são armazenadas como hashes usando `scrypt`, não são retornadas pela API.
- Os logs são emitidos em JSON para stdout e incluem eventos de server, controllers, middlewares, services, models e repositories. Dados de senha e tokens não são registrados.
- Testes automatizados não foram incluídos.
