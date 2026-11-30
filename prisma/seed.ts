// Creates the first admin. Credentials come from env vars passed on the command line,
// so they are never stored in the repo:
//   SEED_ADMIN_EMAIL=me@x.com SEED_ADMIN_PASSWORD='long-password' SEED_ADMIN_NAME='Me' pnpm db:seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || "Admin";

  if (!email || !password || password.length < 8) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (8+ chars).");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Idempotent: promote to admin, never overwrite the password.
    await prisma.user.update({ where: { email }, data: { role: "ADMIN", active: true } });
    console.log(`User ${email} already existed: ensured ADMIN role.`);
    return;
  }

  await prisma.user.create({
    data: { email, name, role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Admin ${email} created.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
