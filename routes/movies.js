import express from "express";
import db from "../db/config.js";
import { ObjectId } from "mongodb";

const router = express.Router();
// return first 50 documents from movies collection
router.get("/", async (req, res) => {
	let results = await db.collection('movies').find({})
		.limit(50)
		.toArray();
	res.status(200).send(results);
});

// Endpoint 5: Encontrar um filme através do seu _id
router.get("/:id", async (req, res, next) => {
	const id = req.params.id;
	if (id === "star" || id.length === 4) { return next(); } // Salta para o endpoint /star ou para /:year
	if (!ObjectId.isValid(id)) { res.status(400).send({ error: "Invalid movie ID" }); }
	const movie = await db.collection("movies").findOne({ _id: new ObjectId(id) });
	if (!movie) { res.status(404).send({ error: "Movie not found" }); }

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
	movie.averageScore = ratingSummary.averageScore ?? null;
	res.status(200).send(movie);
});

// Endpoint 7: Remover um filme através do seu _id
router.delete("/:id", async (req, res) => {
	const id = req.params.id;
	if (!ObjectId.isValid(id)) { res.status(400).send({ error: "Invalid movie ID" }); }
	const movie = await db.collection("movies").deleteOne({ _id: new ObjectId(id) });
	if (!movie) { res.status(404).send({ error: "Movie not found" }); }
	res.status(200).send(movie);
});

// Endpoint 9: Atualizar um filme através do seu _id
router.put("/:id", async (req, res) => {
	const id = req.params.id;
	if (!ObjectId.isValid(id)) { res.status(400).send({ error: "Invalid movie ID" }); }
	if (req.body == null) { res.status(400).send({ error: "Invalid movie update data" }); }

	const fields = [ "classificacao_imdb", "bilheteira_milhoes_usd" ];
	const updates = Object.fromEntries( Object.entries(req.body).filter(([field]) => fields.includes(field)) );

	if (Object.keys(updates).length === 0) { res.status(400).send({ error: "Provide at least one valid field to update" }); }

	const result = await db.collection("movies").updateOne(
		{ _id: new ObjectId(id) },
		{ $set: updates }
	);
	if (result.matchedCount === 0) { res.status(404).send({ error: "Movie not found" }); }
	res.status(200).send({ message: "Movie updated", updatedFields: updates });
});

// Endpoint Extra: Encontrar os filmes de um realizador  
router.get("/director/:director", async (req, res) => {
	const director = req.params.director.replace(/([a-z])([A-Z])/g, "$1 $2");
	let movies = await db.collection("movies").find({ realizador: director }).toArray();
	if (movies.length === 0) { res.status(404).send({ error: "No movies found for the specified director" }); }
	res.status(200).send(movies);
});

router.get("/star", async (req, res) => {

    try {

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

                { $sort: { total5Estrelas: -1, _id: 1 } }

            ]).toArray();

        res.status(200).send(results);

    } catch (error) {
        res.status(500).send("Internal server error");
    }
});

export default router;