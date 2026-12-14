import fs from "node:fs";
import path from "node:path";

export interface ItemRecord {
  id: number;
  name: string;
  type: number;
  rarity: number;
  hits: number;
  hitReset: number;
  tick: number;
  collision: number;
  property: number;
  cat: number;
  clothType: number;
  ingredient: number;
  info: string;
}

interface ItemsIndex {
  version: number;
  count: number;
  items: ItemRecord[];
}

let cachedIndex: ItemsIndex | null = null;

export function getItemsIndex(): ItemsIndex {
  if (cachedIndex) return cachedIndex;

  const jsonPath = path.resolve(process.cwd(), "public/data/items-index.json");
  if (fs.existsSync(jsonPath)) {
    const raw = fs.readFileSync(jsonPath, "utf8");
    cachedIndex = JSON.parse(raw) as ItemsIndex;
    return cachedIndex;
  }

  return { version: 0, count: 0, items: [] };
}
