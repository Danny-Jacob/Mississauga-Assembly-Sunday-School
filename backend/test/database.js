import { MongoClient } from "mongodb";
import { randomBytes } from "node:crypto";
export function testDatabase(mongoUri) {
  if (!mongoUri) throw Error("Supply a replica set URI via the test runner.");
  const testDatabase = "ss_qa_" + randomBytes(12).toString("hex");
  return {
    config: { mongoUri, testDatabase },
    async dispose() {
      const client = await MongoClient.connect(mongoUri);
      try {
        await client.db(testDatabase).dropDatabase();
      } finally {
        await client.close();
      }
    },
  };
}
