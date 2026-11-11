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
//Parte de Rafael Reis
//1: GET /movies - Listar filmes com paginação
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const results = await db.collection("movies").find({}).skip(skip).limit(limit).toArray();

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar os filmes." });
  }
});

// 3: POST /movies - Adicionar 1 ou múltiplos filmes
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

// Extra: GET /movies/genre/:genre - Filtrar filmes por género
router.get("/genre/:genre", async (req, res) => {
  try {
    const { genre } = req.params;
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { genero: { $regex: new RegExp(`^${genre}$`, "i") } };

    const filmes = await db.collection("movies").find(filter).skip(skip).limit(limit).toArray();

    res.status(200).json(filmes);
  } catch (error) {
    res.status(500).json({ error: "Erro ao filtrar os filmes por género." });
  }
});

export default router;
