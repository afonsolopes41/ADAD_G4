import express from "express";
import db from "../db/config.js";
import { ObjectId } from "mongodb";

const router = express.Router();
//Parte de Rafael Reis
//2: GET /users - Listar utilizadores com paginação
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

export default router;  
