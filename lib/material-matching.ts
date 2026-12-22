import type { Material } from "@/src/generated/prisma/client";

const normalize = (value: string) => value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function findMaterial(records: Material[], requested: string) {
  const search = normalize(requested);
  if (!search) return null;
  const ranked = records.map((record) => {
    const candidates = [record.name, record.tradeName ?? "", ...record.aliases].map(normalize);
    const score = candidates.reduce((best, candidate) => {
      if (!candidate) return best;
      if (candidate === search) return Math.max(best, 3);
      if (search.includes(candidate) || candidate.includes(search)) return Math.max(best, 2);
      const searchTokens = new Set(search.split(" "));
      const overlap = candidate.split(" ").some((token) => token.length > 2 && searchTokens.has(token));
      return overlap ? Math.max(best, 1) : best;
    }, 0);
    return { record, score };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score);
  if (!ranked[0] || (ranked[1] && ranked[0].score === ranked[1].score)) return null;
  return ranked[0].record;
}
