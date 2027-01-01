import { config } from "dotenv";
import { database } from "../src/server/database";

// Start from the repository root. Production supplies its own worker URL.
config({ path: "worker/.env", quiet: true });
export const workerDatabase = database();
