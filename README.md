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

- `src/server`: Inicialização da API e carga dos dados de demonstração.
- `src/controllers`: Definição direta das rotas e verbos HTTP.
- `src/middlewares`: Autenticação, tratamento de erros e adaptador para handlers assíncronos.
- `src/services`: Regras de negócio.
- `src/models`: Entidades e erro de aplicação.
- `src/repositories`: Armazenamento em memória.
- `src/utils`: Logging estruturado por camada.
- `swagger.js`: Especificação OpenAPI 3.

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

Por padrão, os testes iniciam a aplicação em uma porta local efêmera e usam o banco em memória. Se `TEST_API_BASE_URL` apontar para `localhost` ou um endereço loopback, a suíte usa essa API já iniciada, outros hosts são recusados porque há casos que alteram dados.

Para executar sem gerar o relatório HTML, use `npm run test:spec`.

## Testes de performance com k6

Instale o k6 separadamente e configure `TEST_USER_EMAIL`, `TEST_USER_PASSWORD` e `TEST_REGISTER_PASSWORD` no `.env` (as mesmas variáveis usadas pela suíte funcional). 

Execute:
```bash
npm run test:performance
```

O comando inicia uma instância efêmera da API ligada somente a `127.0.0.1`, executa o k6 e encerra essa instância ao terminar, não usa nem altera um servidor que já esteja em execução. O perfil sobe de 0 para 50 usuários virtuais em 5 segundos, sustenta a carga por 1 minuto e então reduz para 0 em 5 segundos. Cada VU registra um usuário e cria uma compra apenas uma vez, as demais operações são repetidas durante a sustentação.

São medidas as operações 2XX de saúde, cadastro, login, listagem e consulta de produtos, e listagem, criação e consulta de compras. O threshold de cada operação é p95 abaixo de 200 ms. O processo falha se um threshold ou uma verificação de status falhar. O relatório HTML e o resumo numérico são gravados em `k6/reports/api-performance.html` e exibidos no terminal, relatórios gerados não são versionados.

## Pipeline do GitHub Actions

O workflow `.github/workflows/api-tests.yml` executa em pull requests abertos, reabertos ou atualizados com destino à `main`, e também em pushes para essa branch. Ele instala as dependências com `npm ci`, inicia a API, consulta `/health` a cada segundo até ela ficar pronta e executa `npm test`. A verificação obrigatória `API tests` deve estar habilitada nas regras de proteção da branch `main` para impedir o merge quando o job falhar.

## URLs importantes

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- Especificação OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Health check: `http://localhost:3000/health`

As credenciais de demonstração são definidas em `src/server/seed.js` e referenciadas pelo `.env.example`, o Swagger não inclui esses dados.

## Notas finais

- O armazenamento em memória é destinado a desenvolvimento e demonstração, reiniciar o processo apaga as alteracões feitas durante a execução.
- Senhas são armazenadas como hashes usando `scrypt`, não são retornadas pela API.
- Os logs são emitidos em JSON para stdout e incluem eventos de server, controllers, middlewares, services, models e repositories. Dados de senha e tokens não são registrados.
