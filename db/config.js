import { MongoClient } from "mongodb";

const connectionString = "mongodb+srv://joaoazinheiraalves_db_user:u11FtTkIkyGrr2d8@adad.hlm69z9.mongodb.net/";
const client = new MongoClient(connectionString);

let conn;
try {
	conn = await client.connect();
} catch(e) {
	console.error(e);
}

// Database name
let db = conn.db("ADAD_Projeto_Backend");
export default db;
