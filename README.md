# API de Compras

API REST em JavaScript e Express para cadastro de usuarios, consulta de produtos e realizacao de compras autenticadas por JWT.

## Como instalar e executar

Requisitos: Node.js 18 ou superior e npm.

```bash
npm install
npm start
```

O servidor inicia em `http://localhost:3000`. Para desenvolvimento com reinicio automatico, use `npm run dev`.

Configure as variaveis de ambiente `PORT`, `JWT_SECRET` e `JWT_EXPIRES_IN` conforme `.env.example`. Em ambientes diferentes de desenvolvimento, defina um `JWT_SECRET` forte e exclusivo. Os dados sao mantidos somente na memoria e voltam aos valores de demonstracao quando o processo reinicia.

## Organizacao

- `src/server`: inicializacao da API e carga dos dados de demonstracao.
- `src/controllers`: definicao direta das rotas e verbos HTTP.
- `src/middlewares`: autenticacao, tratamento de erros e adaptador para handlers assincronos.
- `src/services`: regras de negocio.
- `src/models`: entidades e erro de aplicacao.
- `src/repositories`: armazenamento em memoria.
- `src/utils`: logging estruturado por camada.
- `swagger.js`: especificacao OpenAPI 3.

## Endpoints

| Metodo | Rota | Autenticacao | Descricao |
| --- | --- | --- | --- |
| GET | `/health` | Nao | Estado e disponibilidade da API |
| POST | `/api/auth/register` | Nao | Cadastra usuario e retorna usuario e JWT |
| POST | `/api/auth/login` | Nao | Autentica usuario e retorna usuario e JWT |
| GET | `/api/products` | Nao | Lista produtos |
| GET | `/api/products/:id` | Nao | Consulta um produto |
| POST | `/api/purchases` | JWT | Realiza uma compra |
| GET | `/api/purchases` | JWT | Lista as compras do usuario autenticado |
| GET | `/api/purchases/:id` | JWT | Consulta uma compra propria |

Para rotas protegidas, envie `Authorization: Bearer <token>`. O cadastro exige `name`, `email` e `password` com no minimo 8 caracteres. Para realizar uma compra, envie uma lista nao vazia de itens:

```json
{
  "items": [
    { "productId": "produto-cafe", "quantity": 2 }
  ]
}
```

O preco e o total da compra sao registrados no momento da compra. A API valida quantidades inteiras positivas; os produtos de demonstracao nao decrementam estoque.

## Dados de teste

Contas para demonstracao:

| E-mail | Senha |
| --- | --- |
| `ana@example.com` | `compras123` |
| `bruno@example.com` | `compras123` |

O catalogo inicial contem Cafe em graos (`produto-cafe`), Cha verde (`produto-cha`), Caneca ceramica (`produto-caneca`) e Caderno pautado (`produto-livro`). Uma compra de exemplo pertence a conta da Ana.

## Testes automatizados de API

Instale as dependencias com `npm install` e execute `npm test`. A suite usa Mocha e Chai, carrega os casos de `test/compras/data.json` e gera o relatorio HTML Mochawesome em `test/reports/api.html`.

Os testes iniciam a aplicacao em uma porta local efemera e usam o banco em memoria sem alterar um servidor externo. Copie `.env.example` para `.env` e defina um segredo JWT local. As credenciais de teste do exemplo correspondem as contas carregadas por `src/server/seed.js`; se voce altera-las, atualize tambem os dados de seed. O arquivo `.env` nao deve ser versionado.

Para executar sem gerar o relatorio HTML, use `npm run test:spec`.

## URLs importantes

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- Especificacao OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Health check: `http://localhost:3000/health`

As credenciais e demais dados de demonstracao estao documentados somente neste README, nao no Swagger.

## Notas finais

- O armazenamento em memoria e destinado a desenvolvimento e demonstracao; reiniciar o processo apaga as alteracoes feitas durante a execucao.
- Senhas sao armazenadas como hashes usando `scrypt`; nao sao retornadas pela API.
- Os logs sao emitidos em JSON para stdout e incluem eventos de server, controllers, middlewares, services, models e repositories. Dados de senha e tokens nao sao registrados.
- Testes automatizados nao foram incluidos.
