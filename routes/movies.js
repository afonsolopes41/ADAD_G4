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

export default router;