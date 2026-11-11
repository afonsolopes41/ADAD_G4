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

// Pesquisar movie pelo _id
router.get("/:id", async (req, res) => {
	const id = req.params;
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

// Remover movie pelo _id
router.delete("/:id", async (req, res) => {
	const id = req.params;
	if (!ObjectId.isValid(id)) { res.status(400).send({ error: "Invalid movie ID" }); }
	const movie = await db.collection("movies").deleteOne({ _id: new ObjectId(id) });
	if (!movie) { res.status(404).send({ error: "Movie not found" }); }
	res.status(200).send(movie);
});

// Update movie pelo _id
router.put("/:id", async (req, res) => {
	const id = req.params;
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

export default router;