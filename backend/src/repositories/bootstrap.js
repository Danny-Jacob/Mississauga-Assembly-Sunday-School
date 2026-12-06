import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { seedData } from "./seed.js";
import { supplement } from "./supplement.js";

const illustrations = [
  {
    id: "22fe4d57-b060-4f7f-b2fb-21f238284f02",
    file: "garden",
    kind: "teachers",
    record: "mira-ellis",
    alt: "Watering can and seedling from Mira’s early years lesson.",
  },
  {
    id: "20cbcf4c-903c-43e8-8da7-107b65e34210",
    file: "road",
    kind: "events",
    record: "story-map-workshop",
    alt: "Illustrated road through olive trees for the story map workshop.",
  },
];

export async function seedDatabase(
  repos,
  config,
  original = seedData(config.sample),
) {
  await repos.once("initial-staff-v1", async () => {
    for (const { username, password, role } of config.accounts) {
      await repos.accounts.insertSeed({
        id: "initial-" + role.toLowerCase(),
        role,
        username,
        active: true,
        passwordHash: await bcrypt.hash(password, config.rounds || 12),
      });
    }
  });
  await repos.once(
    config.sample ? "sample-catalog-v1" : "site-settings-v1",
    async () => {
      const catalog = structuredClone(original);
      if (config.sample) {
        supplement(catalog);
        for (const asset of illustrations) {
          const bytes = await readFile(
            new URL("./art/" + asset.file + ".webp", import.meta.url),
          );
          await repos.seedImage(asset.id, bytes);
          const record = catalog[asset.kind].find(
            (row) => row.id === asset.record,
          );
          record.image = "/api/media/" + asset.id;
          record.imageAlt = asset.alt;
        }
      }
      for (const [kind, rows] of Object.entries(catalog)) {
        for (const row of rows) await repos[kind].insertSeed(row);
      }
    },
  );
}
