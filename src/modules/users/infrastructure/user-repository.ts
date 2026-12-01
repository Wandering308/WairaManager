import "server-only";
import { prisma } from "@/shared/infrastructure/prisma";
import type { UserRecord } from "@/modules/auth/application/login";
import type { NewUser } from "../domain/new-user";

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  return prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, role: true, active: true, passwordHash: true },
  });
}

export async function findActiveUserById(id: string) {
  return prisma.user.findFirst({
    where: { id, active: true },
    select: { id: true, email: true, name: true, role: true, passwordChangedAt: true },
  });
}

export async function findPasswordHash(id: string) {
  return (await prisma.user.findUnique({ where: { id }, select: { passwordHash: true } }))?.passwordHash ?? null;
}

export async function updatePassword(id: string, passwordHash: string) {
  await prisma.user.update({ where: { id }, data: { passwordHash, passwordChangedAt: new Date() } });
}

export async function listUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
  });
}

export async function emailExists(email: string) {
  return (await prisma.user.count({ where: { email } })) > 0;
}

export async function insertUser(user: Omit<NewUser, "password"> & { passwordHash: string }) {
  return prisma.user.create({ data: user, select: { id: true } });
}

export async function setUserActive(id: string, active: boolean) {
  await prisma.user.update({ where: { id }, data: { active } });
}
