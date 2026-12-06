import { readConfig } from "./config/env.js";
import { connectMongo, applicationDatabase } from "./repositories/mongo.js";
import { seedDatabase } from "./repositories/bootstrap.js";
const config = readConfig();
const mongo = await connectMongo(config);
try {
  await seedDatabase(mongo.repositories, { ...config, sample: true });
  console.log("Sample migration verified in " + applicationDatabase + ".");
} catch (error) {
  console.error("Sample migration failed.", error.name, error.code ?? "");
  process.exitCode = 1;
} finally {
  await mongo.close();
}
