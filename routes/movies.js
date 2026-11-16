import express from "express";
import db from "../db/config.js";
import { ObjectId } from "mongodb";

const router = express.Router();

//Parte de Rafael Reis
//Endpoint 1: GET /movies - Listar filmes com paginação
router.get("/", async (req, res) => {
  try {
    // page mínimo 1; limit entre 1 e 20 (acima de 20 é reduzido a 20)
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const results = await db.collection("movies").find({}).skip(skip).limit(limit).toArray();

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar os filmes." });
  }
});

//Endpoint 3: POST /movies - Adicionar 1 ou múltiplos filmes
router.post("/", async (req, res) => {
  try {
    const data = req.body;

    if (!data || (Array.isArray(data) && data.length === 0) || Object.keys(data).length === 0) {
      return res.status(400).json({ error: "O corpo do pedido está vazio ou inválido." });
    }

    const docs = Array.isArray(data) ? data : [data];
    const result = await db.collection("movies").insertMany(docs);

    res.status(201).json({message: "Registo(s) adicionado(s) com sucesso!",insertedCount: result.insertedCount,insertedIds: result.insertedIds});
  } catch (error) {
    res.status(500).json({error: "Erro ao adicionar o(s) filme(s)."});
  }
});

//Endpoint Extra: GET /movies/genre/:genre - Filtrar filmes por género
router.get("/genre/:genre", async (req, res) => {
  try {
    const { genre } = req.params;
    
    // page mínimo 1; limit entre 1 e 20 (acima de 20 é reduzido a 20)
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = { genero: { $regex: new RegExp(`^${genre}$`, "i") } };

    const filmes = await db.collection("movies").find(filter).skip(skip).limit(limit).toArray();

    res.status(200).json(filmes);
  } catch (error) {
    res.status(500).json({ error: "Erro ao filtrar os filmes por género." });
  }
});



//Parte de João Alves
// Lê e valida ?page= e ?limit= (por defeito 1 e 20; um limit acima de 20 é reduzido a 20).
// Devolve { page, limit, skip } ou { error } com a mensagem para o 400.
function parsePaginacao(query) {
    const page = query.page === undefined ? 1 : Number(query.page);
    const limit = query.limit === undefined ? 20 : Number(query.limit);
    if (!Number.isInteger(page) || page < 1) {
        return { error: "O parâmetro 'page' tem de ser um inteiro maior ou igual a 1" };
    }
    if (!Number.isInteger(limit) || limit < 1) {
        return { error: "O parâmetro 'limit' tem de ser um inteiro maior ou igual a 1" };
    }
    const limitFinal = Math.min(limit, 20);
    return { page, limit: limitFinal, skip: (page - 1) * limitFinal };
}

/* ==========================================================================
   Endpoint 14 — GET /movies/:year?page=1&limit=20
   Lista os filmes que receberam avaliações no ano :year
   (ano da review, não ano de lançamento), com o nº de avaliações
   e a média nesse ano. Paginado (por defeito e máximo: 20).
   Só trata valores com 4 dígitos; tudo o resto (ObjectId, "star", ...)
   passa à rota seguinte com next(), tal como faz o endpoint 5.
   Resposta no mesmo formato dos endpoints 12 e 13:
   [ { _id: <id do filme>, avaliacoesNoAno, mediaNoAno, filme: {...} } ]
   ========================================================================== */
router.get("/:year", async (req, res, next) => {
    const year = req.params.year;
    if (!/^\d{4}$/.test(year)) {
        return next();
    }

    const pag = parsePaginacao(req.query);
    if (pag.error) {
        return res.status(400).json({ error: pag.error });
    }

    try {
        const filmes = await db.collection("users").aggregate([
            // 1 documento por review
            { $unwind: "$avaliacoes" },
            // reviews feitas no ano pedido (a data é uma string "AAAA-MM-DD")
            { $match: { "avaliacoes.data": { $regex: `^${year}-` } } },
            // agrupar por filme: nº de avaliações e média nesse ano
            {
                $group: {
                    _id: "$avaliacoes.item_id",
                    avaliacoesNoAno: { $sum: 1 },
                    mediaNoAno: { $avg: "$avaliacoes.nota" }
                }
            },
            // juntar a informação do filme (item_id -> id do filme)
            { $lookup: { from: "movies", localField: "_id", foreignField: "id", as: "filme" } },
            // filmes que já foram apagados ficam de fora
            { $unwind: "$filme" },
            { $set: { mediaNoAno: { $round: ["$mediaNoAno", 2] } } },
            // mais avaliados primeiro; desempate pelo id do filme (ordem estável entre páginas)
            { $sort: { avaliacoesNoAno: -1, _id: 1 } },
            { $skip: pag.skip },
            { $limit: pag.limit }
        ]).toArray();

        return res.status(200).json(filmes);
    } catch (e) {
        console.error(e);
        return res.status(500).json({ error: "Erro interno do servidor" });
    }
});



//Parte de Rafael Silva
//Endpoint 5: GET /movies/:id - Encontrar um filme através do seu _id
router.get("/:id", async (req, res, next) => {
	try {
		const id = req.params.id;
		if (id === "star" || id.length === 4) { return next(); } // Salta para o endpoint /star ou para /:year
		if (!ObjectId.isValid(id)) { return res.status(400).send({ error: "Invalid movie ID" }); }

		const movie = await db.collection("movies").findOne({ _id: new ObjectId(id) });
		if (!movie) { return res.status(404).send({ error: "Movie not found" }); }

		const ratingSummary = await db.collection("users").aggregate([
			{ $unwind: "$avaliacoes" },
			{ $match: { "avaliacoes.item_id": movie.id } },
			{
				$group: {
					_id: null,
					averageScore: { $avg: "$avaliacoes.nota" }
				}
			}
		]).next();
		
		movie.averageScore = ratingSummary?.averageScore ?? null; // null se o filme ainda não tiver avaliações
		return res.status(200).send(movie);
		
	} catch (error) {
		console.error(error);
		return res.status(500).send({ error: "Internal server error" });
	}
});

//Endpoint 7: DELETE /movies/:id - Remover um filme através do seu _id
router.delete("/:id", async (req, res) => {
	try {
		const id = req.params.id;
		if (!ObjectId.isValid(id)) { return res.status(400).send({ error: "Invalid movie ID" }); }

		const movie = await db.collection("movies").deleteOne({ _id: new ObjectId(id) });
		if (movie.deletedCount === 0) { return res.status(404).send({ error: "Movie not found" }); }
		return res.status(200).send({ message: "Movie deleted", deletedCount: movie.deletedCount });
	} catch (error) {
		console.error(error);
		return res.status(500).send({ error: "Internal server error" });
	}
});

//Endpoint 9: PUT /movies/:id - Atualizar um filme através do seu _id
router.put("/:id", async (req, res) => {
	try {
		const id = req.params.id;
		if (!ObjectId.isValid(id)) { return res.status(400).send({ error: "Invalid movie ID" }); }
		if (req.body == null || typeof req.body !== "object" || Array.isArray(req.body)) {
			return res.status(400).send({ error: "Invalid movie update data" });
		}

		const fields = [ "classificacao_imdb", "bilheteira_milhoes_usd" ];
		const updates = Object.fromEntries( Object.entries(req.body).filter(([field]) => fields.includes(field)) );
		if (Object.keys(updates).length === 0) { return res.status(400).send({ error: "Provide at least one valid field to update" }); }

		const result = await db.collection("movies").updateOne(
			{ _id: new ObjectId(id) },
			{ $set: updates }
		);
		if (result.matchedCount === 0) { return res.status(404).send({ error: "Movie not found" }); }
		return res.status(200).send({ message: "Movie updated", updatedFields: updates });
	} catch (error) {
		console.error(error);
		return res.status(500).send({ error: "Internal server error" });
	}
});

//Endpoint Extra: GET movies/director/:director - Encontrar os filmes de um realizador  
router.get("/director/:director", async (req, res) => {
	try {
		const director = req.params.director.replace(/([a-z])([A-Z])/g, "$1 $2");
		const movies = await db.collection("movies").find({ realizador: director }).toArray();
		if (movies.length === 0) { return res.status(404).send({ error: "No movies found for the specified director" }); }
		return res.status(200).send(movies);
	} catch (error) {
		console.error(error);
		return res.status(500).send({ error: "Internal server error" });
	}
});



//Parte de Gonçalo Batista
// Endpoint 11
// http://localhost:3000/movies/top/25?page=1&limit=20

router.get("/top/:limit", async (req, res) => {

    try {
        const topLimit = Number(req.params.limit);

        const page = Number(req.query.page || 1);
        const requestedLimit = Number(req.query.limit || 20);

        if (!Number.isInteger(topLimit) || topLimit < 1 ||
            !Number.isInteger(page) || page < 1 ||
            !Number.isInteger(requestedLimit) || requestedLimit < 1) {
            return res.status(400).send("Invalid parameters");
        }

        const limit = Math.min(requestedLimit, 20);
        const skip = (page - 1) * limit;

        const results = await db.collection("users")
            .aggregate([
                { $unwind: "$avaliacoes" },

                {
                    $group: {
                        _id: "$avaliacoes.item_id",
                        mediaScore: { $avg: "$avaliacoes.nota" }
                    }
                },

                {
                    $lookup: {
                        from: "movies",
                        localField: "_id",
                        foreignField: "id",
                        as: "filme"
                    }
                },

                { $unwind: "$filme" },

                { $sort: { mediaScore: -1, _id: 1 } },

                { $limit: topLimit },

                { $skip: skip },
                { $limit: limit }

            ]).toArray();

        res.status(200).send(results);

    } catch (error) {
        console.error(error);
        res.status(500).send("Internal server error");
    }
});


// Endpoint 12
// http://localhost:3000/movies/ratings/asc?page=1&limit=20
// http://localhost:3000/movies/ratings/desc?page=1&limit=20

router.get("/ratings/:order", async (req, res) => {

    try {
        const order = req.params.order;
        let sortOrder;

        if (order === "asc") {
            sortOrder = 1;
        } else if (order === "desc") {
            sortOrder = -1;
        } else {
            return res.status(400).send("Invalid order");
        }

        const page = Number(req.query.page || 1);
        const requestedLimit = Number(req.query.limit || 20);

        if (!Number.isInteger(page) || page < 1 ||
            !Number.isInteger(requestedLimit) || requestedLimit < 1) {
            return res.status(400).send("Invalid parameters");
        }

        const limit = Math.min(requestedLimit, 20);
        const skip = (page - 1) * limit;

        const results = await db.collection("users")
            .aggregate([
                { $unwind: "$avaliacoes" },

                {
                    $group: {
                        _id: "$avaliacoes.item_id",
                        totalAvaliacoes: { $sum: 1 }
                    }
                },

                {
                    $lookup: {
                        from: "movies",
                        localField: "_id",
                        foreignField: "id",
                        as: "filme"
                    }
                },

                { $unwind: "$filme" },

                { $sort: { totalAvaliacoes: sortOrder, _id: 1 } },

                { $skip: skip },
                { $limit: limit }

            ]).toArray();

        res.status(200).send(results);

    } catch (error) {
        console.error(error);
        res.status(500).send("Internal server error");
    }
});


// Endpoint 13
// http://localhost:3000/movies/star?page=1&limit=20

router.get("/star", async (req, res) => {

    try {
        const page = Number(req.query.page || 1);
        const requestedLimit = Number(req.query.limit || 20);

        if (!Number.isInteger(page) || page < 1 ||
            !Number.isInteger(requestedLimit) || requestedLimit < 1) {
            return res.status(400).send("Invalid parameters");
        }

        const limit = Math.min(requestedLimit, 20);
        const skip = (page - 1) * limit;

        const results = await db.collection("users")
            .aggregate([
                { $unwind: "$avaliacoes" },

                { $match: { "avaliacoes.nota": 5 } },

                {
                    $group: {
                        _id: "$avaliacoes.item_id",
                        total5Estrelas: { $sum: 1 }
                    }
                },

                {
                    $lookup: {
                        from: "movies",
                        localField: "_id",
                        foreignField: "id",
                        as: "filme"
                    }
                },

                { $unwind: "$filme" },

                { $sort: { total5Estrelas: -1, _id: 1 } },

                { $skip: skip },
                { $limit: limit }

            ]).toArray();

        res.status(200).send(results);

    } catch (error) {
        console.error(error);
        res.status(500).send("Internal server error");
    }
});


// Endpoint Extra
// http://localhost:3000/movies/between/2020/2000?page=1&limit=20

router.get("/between/:year1/:year2", async (req, res) => {

    try {
        let year1 = Number(req.params.year1);
        let year2 = Number(req.params.year2);
        let year_aux = 0;

        if (!Number.isInteger(year1) || year1 < 1 ||
            !Number.isInteger(year2) || year2 < 1) {
            return res.status(400).send("Invalid year");
        }

        if (year1 > year2) {
            year_aux = year1;
            year1 = year2;
            year2 = year_aux;
        }

        const page = Number(req.query.page || 1);
        const requestedLimit = Number(req.query.limit || 20);

        if (!Number.isInteger(page) || page < 1 ||
            !Number.isInteger(requestedLimit) || requestedLimit < 1) {
            return res.status(400).send("Invalid parameters");
        }

        const limit = Math.min(requestedLimit, 20);
        const skip = (page - 1) * limit;

        const results = await db.collection("movies")
            .find({
                ano_lancamento: {
                    $gte: year1,
                    $lte: year2
                }
            })
            .sort({ ano_lancamento: 1, id: 1 })
            .skip(skip)
            .limit(limit)
            .toArray();

        if (results.length === 0 && page === 1) {
            return res.status(404).send("Movies not found");
        }

        res.status(200).send(results);

    } catch (error) {
        console.error(error);
        res.status(500).send("Internal server error");
    }
});

export default router;
