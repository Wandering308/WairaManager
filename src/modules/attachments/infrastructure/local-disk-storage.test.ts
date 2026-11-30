import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalDiskStorage } from "./local-disk-storage";

let root: string;
let storage: LocalDiskStorage;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "wm-storage-"));
  storage = new LocalDiskStorage(root);
});
afterEach(() => rm(root, { recursive: true, force: true }));

describe("LocalDiskStorage", () => {
  it("saves, reads and deletes a file", async () => {
    await storage.save("3/abc.png", new Uint8Array([1, 2, 3]));
    expect([...(await storage.read("3/abc.png"))]).toEqual([1, 2, 3]);
    await storage.delete("3/abc.png");
    await expect(storage.read("3/abc.png")).rejects.toThrow();
  });

  it("refuses keys that escape the storage folder", async () => {
    await expect(storage.save("../evil.txt", new Uint8Array([1]))).rejects.toThrow("Invalid storage key");
    await expect(storage.read("3/../../evil.txt")).rejects.toThrow("Invalid storage key");
  });

  it("ignores deleting a file that is already gone", async () => {
    await expect(storage.delete("3/missing.png")).resolves.toBeUndefined();
  });
});
