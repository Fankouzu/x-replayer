import { Database } from "bun:sqlite";
import { readFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";

const DATABASE_PATH = process.env.DATABASE_PATH || "./data/twitter-bot.db";
const SCHEMA_PATH = join(import.meta.dir, "schema.sql");

async function initDb() {
  console.log(`Initializing database at: ${DATABASE_PATH}`);

  try {
    // Ensure data directory exists
    const dbDir = dirname(DATABASE_PATH);
    if (!existsSync(dbDir)) {
      console.log(`Creating directory: ${dbDir}`);
      mkdirSync(dbDir, { recursive: true });
    }

    // Read schema
    if (!existsSync(SCHEMA_PATH)) {
      throw new Error(`Schema file not found at: ${SCHEMA_PATH}`);
    }
    const schema = readFileSync(SCHEMA_PATH, "utf8");

    // Connect to database
    const db = new Database(DATABASE_PATH);

    // Execute schema
    // Bun's sqlite execute() can run multiple statements
    db.run(schema);

    console.log("Database initialized successfully!");
    db.close();
  } catch (error) {
    console.error("Failed to initialize database:", error);
    process.exit(1);
  }
}

initDb();
