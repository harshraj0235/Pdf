// Picks the Prisma datasource for the current environment:
// SQLite locally (DATABASE_URL=file:...), Postgres when DATABASE_URL is postgres://...
// (Vercel + Neon sets it). Then syncs the schema when PRISMA_DB_PUSH=1 or on Vercel.
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const url = process.env.DATABASE_URL || "";
const isPg = /^postgres(ql)?:\/\//.test(url);
const file = "prisma/schema.prisma";
let schema = readFileSync(file, "utf8");
const direct = process.env.DATABASE_URL_UNPOOLED ? 'directUrl = env("DATABASE_URL_UNPOOLED")' : "";
schema = schema.replace(
  /datasource db \{[\s\S]*?\}/,
  `datasource db {\n  provider = "${isPg ? "postgresql" : "sqlite"}"\n  url      = env("DATABASE_URL")\n  ${direct}\n}`,
);
writeFileSync(file, schema);
console.log(`[prepare-db] provider=${isPg ? "postgresql" : "sqlite"}`);

execSync("npx prisma generate", { stdio: "inherit" });
if (url && (process.env.VERCEL || process.env.PRISMA_DB_PUSH === "1")) {
  execSync("npx prisma db push --skip-generate", { stdio: "inherit" });
}
