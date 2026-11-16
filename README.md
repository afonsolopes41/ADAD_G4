# ADAD – Projeto 1: Back-end REST API (Grupo 4)

REST API desenvolvida para a unidade curricular de **Armazenamento de Dados em Ambientes Descentralizados** (Mestrado em Engenharia de Telecomunicações e Informática – ISCTE).

A API dá suporte a uma futura aplicação Front-end sobre um catálogo de filmes, permitindo operações CRUD sobre filmes e utilizadores e consultas sobre as avaliações (reviews) feitas pelos utilizadores.

- **Dataset do grupo:** `filmes.json` → coleção `movies`
- **Utilizadores e avaliações:** `users.json` → coleção `users`

📄 **Documentação da API (Postman):** https://documenter.getpostman.com/view/60044699/2sBYHaPxQ6 (não o final)

---

## Tecnologias

| Tecnologia | Utilização |
|---|---|
| [Node.js](https://nodejs.org/) | Ambiente de execução |
| [Express.js](https://expressjs.com/) | Framework do servidor e definição das rotas |
| [MongoDB](https://www.mongodb.com/) (Atlas) + driver oficial | Base de dados e queries / pipelines de agregação |
| [Nodemon](https://nodemon.io/) | Reinício automático do servidor em desenvolvimento |
| [Postman](https://www.postman.com/) | Testes dos pedidos HTTP e documentação da API |

## Estrutura do projeto

```
├── app.js              # Ponto de entrada: inicia o Express e regista as rotas
├── db/
│   └── config.js       # Ligação ao MongoDB (uma única ligação partilhada)
├── routes/
│   ├── movies.js       # Endpoints da coleção movies
│   └── users.js        # Endpoints da coleção users
├── utils/
│   └── helpers.js      # Funções partilhadas (ids, paginação, erros)
├── package.json
└── API documentation   # Link para a documentação publicada no Postman
```

## Como executar

**Requisitos:** Node.js (versão LTS) e uma base de dados MongoDB (local ou Atlas).

1. **Clonar o repositório e instalar as dependências**
   ```bash
   git clone https://github.com/afonsolopes41/ADAD_G4.git
   cd ADAD_G4
   npm install
   ```
2. **Preparar a base de dados:** importar `filmes.json` para a coleção `movies` e `users.json` para a coleção `users` (por exemplo, com o MongoDB Compass em *Add Data → Import JSON*).
3. **Configurar a ligação:** em `db/config.js`, indicar a connection string e o nome da base de dados.
4. **Arrancar o servidor**
   ```bash
   npm start
   ```
   O servidor fica disponível em `http://localhost:3000`.

---

## Endpoints

### Filmes (`/movies`)

| # | Método | Rota | Descrição |
|---|---|---|---|
| 1 | GET | `/movies` | Lista todos os filmes, com paginação |
| 3 | POST | `/movies` | Adiciona 1 ou vários filmes |
| 5 | GET | `/movies/:id` | Pesquisa um filme pelo `_id`, incluindo o *average score* |
| 7 | DELETE | `/movies/:id` | Remove um filme pelo `_id` |
| 9 | PUT | `/movies/:id` | Atualiza um filme |
| 11 | GET | `/movies/top/:limit` | Top N filmes com maior média de avaliações, por ordem decrescente |
| 12 | GET | `/movies/ratings/:order` | Filmes ordenados pelo n.º total de avaliações (`asc` ou `desc`) |
| 13 | GET | `/movies/star` | Filmes com mais avaliações de 5 estrelas |
| 14 | GET | `/movies/:year` | Filmes avaliados no ano indicado |

### Utilizadores (`/users`)

| # | Método | Rota | Descrição |
|---|---|---|---|
| 2 | GET | `/users` | Lista todos os utilizadores, com paginação |
| 4 | POST | `/users` | Adiciona 1 ou vários utilizadores |
| 6 | GET | `/users/:id` | Pesquisa um utilizador, incluindo o top 3 dos filmes que avaliou |
| 8 | DELETE | `/users/:id` | Remove um utilizador (pelo `_id` ou pelo `id` numérico) |
| 10 | PUT | `/users/:id` | Atualiza um utilizador (pelo `_id` ou pelo `id` numérico) |
| 15 | POST | `/users/:id/review/:dataset_id` | Adiciona uma review de um utilizador a um filme |

### Endpoints definidos pelo grupo

| Método | Rota | Descrição |
|---|---|---|
| GET | `/movies/genre/:genre` | Filmes de um género com paginação |
| GET | `/movies/director/:director` | Filmes de um realizador |
| GET | `/movies/between/:year1/:year2` | Filmes lançados entre dois anos (inclusive), com paginação |
| GET | `/users/:id/recomendacoes` | Recomendações personalizadas: filmes do género favorito do utilizador que ainda não avaliou |

## Convenções

- **Paginação:** as listagens aceitam `?page=` (por defeito 1) e `?limit=` (por defeito 20). Nenhum pedido devolve mais de 20 documentos sem paginação.
  Exemplo: `GET /movies?page=2&limit=10`
- **Respostas:** em JSON. Em caso de erro, é devolvido um objeto com o campo `error`.
- **Códigos de estado HTTP:**

| Código | Significado |
|---|---|
| 200 OK | Pedido de leitura, atualização ou remoção concluído com sucesso |
| 201 Created | Documento(s) inserido(s) com sucesso |
| 400 Bad Request | Corpo do pedido ou parâmetros inválidos |
| 404 Not Found | O documento pedido não existe |
| 409 Conflict | Já existe um documento com o mesmo `_id` |
| 500 Internal Server Error | Falha na ligação ao MongoDB ou erro inesperado |

---

## Equipa

| Nome | N.º | Endpoints |
|---|---|---|
| Afonso Lopes | 122631 | 4, 8, 10 · integração do código e relatório |
| Rafael Reis | 122616 | 1, 2, 3 · extra: filmes por género |
| Rafael Silva | 122638 | 5, 7, 9 · extra: filmes por realizador |
| Gonçalo Batista | 122623 | 11, 12, 13 · extra: filmes entre dois anos |
| João Alves | 123488 | 6, 14, 15 · extra: recomendações por género favorito |
