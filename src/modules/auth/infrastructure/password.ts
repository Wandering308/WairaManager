import bcrypt from "bcryptjs";

const ROUNDS = 12;

// Same cost as real hashes, so comparing against it takes as long as a real check.
let dummyHash: string | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync("dummy-password-never-matches", ROUNDS));

export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);

export async function verifyPassword(plain: string, hash: string | null): Promise<boolean> {
  if (hash === null) {
    await bcrypt.compare(plain, getDummyHash());
    return false;
  }
  return bcrypt.compare(plain, hash);
}
