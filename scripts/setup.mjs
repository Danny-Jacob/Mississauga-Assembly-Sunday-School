import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
const path = new URL("../backend/.env", import.meta.url);
const example = await readFile(
  new URL("../backend/.env.example", import.meta.url),
  "utf8",
);
const password = () => randomBytes(24).toString("base64url");
let contents = example;
for (const [key, value] of Object.entries({
  ADMIN_USERNAME: "admin-" + randomBytes(3).toString("hex"),
  ADMIN_PASSWORD: password(),
  TEACHER_USERNAME: "teacher-" + randomBytes(3).toString("hex"),
  TEACHER_PASSWORD: password(),
}))
  contents = contents.replace(
    new RegExp("^" + key + "=$", "m"),
    key + "=" + value,
  );
try {
  await writeFile(path, contents, { flag: "wx", mode: 0o600 });
  console.log(
    "Created backend/.env with unique staff credentials. Read that local file to sign in at /staff.",
  );
} catch (err) {
  if (err.code !== "EEXIST") throw err;
  console.log("Your existing backend/.env is ready to use.");
}
