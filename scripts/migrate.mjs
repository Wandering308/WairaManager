// `pnpm db:migrate --name <change>`: runs `prisma migrate dev` with the given arguments and then
// regenerates the client (Prisma 7 no longer does it after migrating). A plain
// "migrate dev && generate" script would pass the arguments to `generate` instead.
import { spawnSync } from "node:child_process";

const run = (args) => {
  const result = spawnSync("pnpm", ["exec", "prisma", ...args], { stdio: "inherit", shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

run(["migrate", "dev", ...process.argv.slice(2)]);
run(["generate"]);
