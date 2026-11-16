import express from "express";
import db from "../db/config.js";
import { ObjectId } from "mongodb";

const router = express.Router();
const COLLECTION = "users";

// Parte de Rafael Reis
// Endpoint 2: GET /users - Listar utilizadores com paginação
router.get("/", async (req, res) => {
  try {
    // page mínimo 1; limit entre 1 e 20 (acima de 20 é reduzido a 20)
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const results = await db.collection("users").find({}).skip(skip).limit(limit).toArray();
    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar os utilizadores." });
  }
});


// Parte de Afonso Lopes
// Converte o :id do URL no filtro certo:
// 24 caracteres hex -> _id (ObjectId); inteiro positivo -> campo "id" do dataset
// Usada pelos endpoints 6, 8, 10, 15 e Extra 4
function buildIdFilter(id) {
  if (/^[0-9a-fA-F]{24}$/.test(id)) {
    return { _id: new ObjectId(id) };
  }
  if (/^\d+$/.test(id)) {
    const numericId = Number(id);
    return Number.isSafeInteger(numericId) && numericId > 0 ? { id: numericId } : null;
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

    const updated = result;

    if (!updated) {
      return res.status(404).json({ error: "Utilizador não encontrado." });
    }

    return res.status(200).json({ message: "Utilizador atualizado com sucesso.", user: updated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno ao atualizar utilizador." });
  }
});



// Parte de João Alves
// Data de hoje no formato do dataset (AAAA-MM-DD), na hora de Lisboa
function dataDeHoje() {
    return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });
}

const ERRO_ID_USER = "O id do utilizador tem de ser um _id (24 caracteres hexadecimais) ou um id numérico";

/* ==========================================================================
   Endpoint 6 — GET /users/:id
   :id = _id (ObjectId) ou id numérico do dataset (como nos endpoints 8 e 10).
   Devolve o utilizador e o campo top3: os 3 filmes que ele avaliou melhor.
   - Reviews repetidas do mesmo filme: conta só a mais recente.
   - Empate na nota: ganha a review mais recente.
   - Reviews de filmes que já foram apagados não entram no top 3.
   ========================================================================== */
router.get("/:id", async (req, res) => {
    const filtro = buildIdFilter(req.params.id);
    if (!filtro) {
        return res.status(400).json({ error: ERRO_ID_USER });
    }

    try {
        const user = await db.collection("users").findOne(filtro);
        if (!user) {
            return res.status(404).json({ error: `Utilizador ${req.params.id} não encontrado` });
        }

        const top3 = await db.collection("users").aggregate([
            { $match: { _id: user._id } },
            // 1 documento por review; "pos" guarda a posição no array (desempate entre reviews do mesmo dia)
            { $unwind: { path: "$avaliacoes", includeArrayIndex: "pos" } },
            // mais recentes primeiro, para o $first do $group apanhar a última review de cada filme
            { $sort: { "avaliacoes.data": -1, pos: -1 } },
            {
                $group: {
                    _id: "$avaliacoes.item_id",
                    nota: { $first: "$avaliacoes.nota" },
                    comentario: { $first: "$avaliacoes.comentario" },
                    data: { $first: "$avaliacoes.data" }
                }
            },
            // juntar a informação do filme (antes do $limit, para um filme apagado não ocupar um lugar do top)
            { $lookup: { from: "movies", localField: "_id", foreignField: "id", as: "filme" } },
            { $unwind: "$filme" },
            // melhor nota primeiro; em caso de empate, a review mais recente
            { $sort: { nota: -1, data: -1, _id: 1 } },
            { $limit: 3 },
            { $project: { _id: 0, nota: 1, comentario: 1, data: 1, filme: 1 } }
        ]).toArray();

        return res.status(200).json({ ...user, top3 });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ error: "Erro interno do servidor" });
    }
});

/* ==========================================================================
   Endpoint 15 — POST /users/:id/review/:dataset_id
   Adiciona uma review do utilizador :id ao filme :dataset_id.
   Os dois ids aceitam _id (ObjectId) ou id numérico.
   Body: { "nota": 1-5, "comentario": "texto (opcional)" }
   ========================================================================== */
router.post("/:id/review/:dataset_id", async (req, res) => {
    const filtroUser = buildIdFilter(req.params.id);
    const filtroFilme = buildIdFilter(req.params.dataset_id);
    if (!filtroUser || !filtroFilme) {
        return res.status(400).json({ error: "O id do utilizador e o id do filme têm de ser um _id (24 caracteres hexadecimais) ou um id numérico" });
    }

    const { nota, comentario } = req.body || {};
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
        return res.status(400).json({ error: "O campo 'nota' é obrigatório e tem de ser um inteiro entre 1 e 5" });
    }
    if (comentario !== undefined && (typeof comentario !== "string" || comentario.length > 500)) {
        return res.status(400).json({ error: "O campo 'comentario' tem de ser texto (máx. 500 caracteres)" });
    }

    try {
        const filme = await db.collection("movies").findOne(
            filtroFilme,
            { projection: { _id: 1, id: 1, titulo: 1 } }
        );
        if (!filme) {
            return res.status(404).json({ error: `Filme ${req.params.dataset_id} não encontrado` });
        }
        // as reviews ligam-se ao filme pelo id numérico (item_id); sem ele a review ficaria órfã
        if (!Number.isInteger(filme.id)) {
            return res.status(400).json({ error: `O filme ${req.params.dataset_id} não tem o campo 'id' numérico, que liga as avaliações ao filme (item_id)` });
        }

        // mesmo formato das reviews do dataset (data em "AAAA-MM-DD")
        const review = {
            item_id: filme.id,
            nota,
            comentario: comentario ?? "",
            data: dataDeHoje()
        };

        const resultado = await db.collection("users").updateOne(
            filtroUser,
            { $push: { avaliacoes: review } }
        );
        if (resultado.matchedCount === 0) {
            return res.status(404).json({ error: `Utilizador ${req.params.id} não encontrado` });
        }

        return res.status(201).json({
            message: "Review adicionada com sucesso.",
            userId: req.params.id,
            filme,
            review
        });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ error: "Erro interno do servidor" });
    }
});

/* ==========================================================================
   Endpoint Extra 4 — GET /users/:id/recomendacoes?limit=5
   Recomenda filmes do género favorito do utilizador que ele ainda não avaliou,
   ordenados pela média das avaliações de todos os utilizadores (averageScore).
   Género favorito = género com mais filmes avaliados com nota >= 4.
   Desempate: maior nota média dada ao género, depois a review mais recente.
   Se não houver filmes por ver nesse género, passa ao género seguinte;
   se não houver nenhum, recomenda os filmes por ver com melhor média geral.
   Só entram filmes com o id numérico (os únicos que podem ter avaliações).
   ========================================================================== */
router.get("/:id/recomendacoes", async (req, res) => {
    const filtro = buildIdFilter(req.params.id);
    if (!filtro) {
        return res.status(400).json({ error: ERRO_ID_USER });
    }
    const limit = req.query.limit === undefined ? 5 : Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
        return res.status(400).json({ error: "O parâmetro 'limit' tem de ser um inteiro entre 1 e 20" });
    }

    try {
        const user = await db.collection("users").findOne(
            filtro,
            { projection: { _id: 1, id: 1, nome: 1, avaliacoes: 1 } }
        );
        if (!user) {
            return res.status(404).json({ error: `Utilizador ${req.params.id} não encontrado` });
        }

        // filmes que o utilizador já avaliou (não se recomendam)
        const vistos = [...new Set((user.avaliacoes || []).map(a => a.item_id))];

        // 1) ranking dos géneros de que o utilizador gosta
        const generos = await db.collection("users").aggregate([
            { $match: { _id: user._id } },
            { $unwind: { path: "$avaliacoes", includeArrayIndex: "pos" } },
            { $sort: { "avaliacoes.data": -1, pos: -1 } },
            // última review de cada filme
            {
                $group: {
                    _id: "$avaliacoes.item_id",
                    nota: { $first: "$avaliacoes.nota" },
                    data: { $first: "$avaliacoes.data" }
                }
            },
            { $match: { nota: { $gte: 4 } } },
            { $lookup: { from: "movies", localField: "_id", foreignField: "id", as: "filme" } },
            { $unwind: "$filme" },
            {
                $group: {
                    _id: "$filme.genero",
                    filmesGostados: { $sum: 1 },
                    notaMedia: { $avg: "$nota" },
                    ultimaReview: { $max: "$data" }
                }
            },
            { $sort: { filmesGostados: -1, notaMedia: -1, ultimaReview: -1, _id: 1 } }
        ]).toArray();

        // 2) filmes que o utilizador ainda não avaliou
        const porVer = await db.collection("movies")
            .find({ id: { $type: "number", $nin: vistos } })
            .toArray();

        // 3) primeiro género (por ordem de preferência) que ainda tenha filmes por ver;
        //    se nenhum tiver, os candidatos são todos os filmes por ver
        const favorito = generos.find(g => porVer.some(f => f.genero === g._id));
        const generoFavorito = favorito ? favorito._id : null;
        const candidatos = favorito ? porVer.filter(f => f.genero === generoFavorito) : porVer;

        // 4) média e nº de avaliações de cada candidato (todas as reviews de todos os utilizadores)
        const estatisticas = await db.collection("users").aggregate([
            { $unwind: "$avaliacoes" },
            { $match: { "avaliacoes.item_id": { $in: candidatos.map(f => f.id) } } },
            {
                $group: {
                    _id: "$avaliacoes.item_id",
                    averageScore: { $avg: "$avaliacoes.nota" },
                    totalAvaliacoes: { $sum: 1 }
                }
            }
        ]).toArray();
        const statsPorId = new Map(estatisticas.map(s => [s._id, s]));

        const recomendacoes = candidatos
            .map(f => {
                const s = statsPorId.get(f.id);
                return {
                    ...f,
                    averageScore: s ? Math.round(s.averageScore * 100) / 100 : null,
                    totalAvaliacoes: s ? s.totalAvaliacoes : 0
                };
            })
            // melhor média primeiro (filmes sem avaliações no fim); desempate: mais avaliações, depois id
            .sort((a, b) =>
                (b.averageScore ?? -1) - (a.averageScore ?? -1) ||
                b.totalAvaliacoes - a.totalAvaliacoes ||
                a.id - b.id)
            .slice(0, limit);

        return res.status(200).json({
            _id: user._id,
            id: user.id,
            nome: user.nome,
            generoFavorito,
            criterio: generoFavorito
                ? `Filmes de ${generoFavorito} que ainda não avaliou, ordenados pela média geral`
                : "Sem género favorito com filmes por ver: filmes ainda não avaliados com melhor média geral",
            recomendacoes
        });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ error: "Erro interno do servidor" });
    }
});

export default router;
