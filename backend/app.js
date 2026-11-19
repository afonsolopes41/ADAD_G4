import express from 'express'
import movies from "./routes/movies.js";
import users from "./routes/users.js";
import cors from 'cors';
const app = express()
const port = 3000
app.use(cors());
app.use(express.json());
// Load the /movies routes
app.use("/movies", movies);
// Load the /users routes
app.use("/users", users);


// Rotas que não existem -> 404 em JSON (em vez da página HTML do Express)
app.use((req, res) => {
  res.status(404).json({ error: "Rota não encontrada" });
});

// Erros não tratados pelas rotas (ex.: JSON mal formado no body -> 400)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON mal formado no corpo do pedido" });
  }
  console.error(err);
  return res.status(500).json({ error: "Erro interno do servidor" });
});


app.listen(port, () => {
  console.log(`backend listening on port ${port}`)
})
