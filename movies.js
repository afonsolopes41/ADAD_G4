
import express from "express";
import db from "../db/config.js";

const router = express.Router();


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
