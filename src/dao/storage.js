import fs from "node:fs";
import path from "node:path";

function databasePath() {
  return process.env.DB_FILE || path.resolve(process.cwd(), "data/db.json");
}

export function readDatabase() {
  const file = databasePath();
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ plants: [], waterings: [] }, null, 2));
  }
  const content = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(content.plants) || !Array.isArray(content.waterings)) {
    throw new Error("Invalid database format: plants and waterings must be arrays");
  }
  return content;
}

export function changeDatabase(mutator) {
  const file = databasePath();
  const database = readDatabase();
  const result = mutator(database);
  const tempFile = `${file}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(database, null, 2));
  fs.renameSync(tempFile, file);
  return result;
}
