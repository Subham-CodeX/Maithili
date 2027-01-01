import { randomUUID } from "node:crypto";

export const createSlug = (value = "") => {
  return String(value)
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
};

export const createUniqueProductSlug = (
  name
) => {
  const base =
    createSlug(name)
      .slice(0, 150)
      .replace(/-+$/g, "") ||
    "product";

  const suffix = randomUUID();

  return `${base}-${suffix}`;
};