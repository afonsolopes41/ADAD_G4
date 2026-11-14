import express from "express";
import db from "../db/config.js";
import { ObjectId } from "mongodb";

const router = express.Router();
const COLLECTION = "users";

// Parte de Rafael Reis
// Endpoint 2: GET /users - Listar utilizadores com paginação
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const results = await db.collection("users").find({}).skip(skip).limit(limit).toArray();
    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar os utilizadores." });
  }
});


// Parte de Afonso Lopes
// Converte o :id do URL no filtro certo:
// 24 caracteres hex -> _id (ObjectId); número -> campo "id" do dataset
function buildIdFilter(id) {
  if (ObjectId.isValid(id) && String(new ObjectId(id)) === id) {
    return { _id: new ObjectId(id) };
  }
  if (/^\d+$/.test(id)) {
    return { id: Number(id) };
  }
  return null;
}

// Verifica se é um objeto JSON normal (não array, não null)
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ---------------------------------------------------------------------
// #4 POST /users — adicionar 1 ou múltiplos utilizadores
// Body: um objeto { ... } ou um array [ { ... }, { ... } ]
// 201 Created | 400 Bad Request  |  409 Conflict |  500 Internal Server Error
//   POST http://localhost:3000/users
//     Body: {"nome":"Teste 1","email":"teste1@exemplo.pt"}          -> 201 (1 user)
//     Body: [{"nome":"Teste 2"},{"nome":"Teste 3"}]                 -> 201 (2 users)
//     Body: []                                                      -> 400
//     Body: {"_id":"<_id existente>","nome":"Dup"}                  -> 409
// ---------------------------------------------------------------------
router.post("/", async (req, res) => {
  try {
    const body = req.body;
    const users = Array.isArray(body) ? body : [body];

    // Validação: não pode ser vazio e todos os elementos têm de ser objetos com conteúdo
    if (users.length === 0 || !users.every((u) => isPlainObject(u) && Object.keys(u).length > 0)) {
      return res.status(400).json({
        error: "Body inválido: envie um utilizador (objeto) ou uma lista de utilizadores (array de objetos).",
      });
    }

    // Converte _id enviado em string para ObjectId, se vier no formato certo
    for (const u of users) {
      if (typeof u._id === "string" && ObjectId.isValid(u._id)) {
        u._id = new ObjectId(u._id);
      }
    }

    const collection = db.collection(COLLECTION);
    const result = await collection.insertMany(users);

    return res.status(201).json({
      message: `${result.insertedCount} utilizador(es) adicionado(s) com sucesso.`,
      insertedCount: result.insertedCount,
      insertedIds: Object.values(result.insertedIds),
    });
  } catch (err) {
    // 11000 = chave duplicada (ex.: _id já existe)
    if (err.code === 11000) {
      return res.status(409).json({ error: "Já existe um utilizador com esse _id.", details: err.keyValue });
    }
    console.error(err);
    return res.status(500).json({ error: "Erro interno ao adicionar utilizador(es)." });
  }
});

// ---------------------------------------------------------------------
// #8 DELETE /users/:id — remover user pelo _id (ou pelo id numérico)
// 200 OK | 400 Bad Request | 404 Not Found | 500 Internal Server Error
//   DELETE http://localhost:3000/users/<_id existente>             -> 200
//   DELETE http://localhost:3000/users/<o mesmo _id outra vez>     -> 404
//   DELETE http://localhost:3000/users/abc                         -> 400
// ---------------------------------------------------------------------
router.delete("/:id", async (req, res) => {
  try {
    const filter = buildIdFilter(req.params.id);
    if (filter === null) {
      return res.status(400).json({ error: "ID inválido." });
    }

    const collection = db.collection(COLLECTION);
    const result = await collection.deleteOne(filter);

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Utilizador não encontrado." });
    }

    return res.status(200).json({ message: "Utilizador removido com sucesso.", id: req.params.id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno ao remover utilizador." });
  }
});

// ---------------------------------------------------------------------
// #10 PUT /users/:id — update user
// Body: campos a alterar, ex. { "nome": "Novo Nome", "idade": 30 }
// Só altera os campos enviados ($set); o _id não pode ser alterado.
// 200 OK | 400 Bad Request | 404 Not Found | 500 Internal Server Error
//   PUT http://localhost:3000/users/2
//     Body: {"nome":"Nome Alterado","idade":30}                    -> 200
//   PUT http://localhost:3000/users/aaaaaaaaaaaaaaaaaaaaaaaa
//     Body: {"nome":"X"}                                           -> 404
//   PUT http://localhost:3000/users/abc
//     Body: {"nome":"X"}                                           -> 400
//   PUT http://localhost:3000/users/2
//     Body: {"_id":"123"}                                          -> 400
// ---------------------------------------------------------------------
router.put("/:id", async (req, res) => {
  try {
    const filter = buildIdFilter(req.params.id);
    if (filter === null) {
      return res.status(400).json({ error: "ID inválido." });
    }

    const updates = req.body;
    if (!isPlainObject(updates) || Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "Body inválido: envie um objeto com os campos a atualizar." });
    }

    // Impede a alteração dos identificadores (_id e id)
    delete updates._id;
    delete updates.id;
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "Os campos _id e id não podem ser alterados." });
    }

    const collection = db.collection(COLLECTION);
    const result = await collection.findOneAndUpdate(
      filter,
      { $set: updates },
      { returnDocument: "after" }
    );

    // Driver MongoDB v6+ devolve o documento diretamente; v4/v5 devolve { value }
    const updated = result && result.value !== undefined ? result.value : result;

    if (!updated) {
      return res.status(404).json({ error: "Utilizador não encontrado." });
    }

    return res.status(200).json({ message: "Utilizador atualizado com sucesso.", user: updated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno ao atualizar utilizador." });
  }
});

export default router;  
