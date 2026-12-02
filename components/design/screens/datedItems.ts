import { seedItems, type ItemDraft } from "@/lib/itemStore";

/**
 * 문항의 처음 값은 만든 때와 고친 때가 같아 일시 · 수정일시 두 칸이 같은 글자로 선다. 셋 중 둘은 며칠 뒤에
 * 고친 것으로 세운다(/design8). 문항 ID에 만든 날이 들어 있으므로 일시는 건드리지 않는다.
 */
const later = (at: string, k: number) => {
  const m = /^(\d{4}-\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(at);
  if (!m || k % 3 === 0) return at;
  const day = Math.min(28, Number(m[2]) + (k % 5) + 1);
  return `${m[1]}-${String(day).padStart(2, "0")} ${String(9 + (k % 8)).padStart(2, "0")}:${String((k * 7) % 60).padStart(2, "0")}`;
};

export const datedItems: ItemDraft[] = seedItems.map((i, k) => ({ ...i, updatedAt: later(i.updatedAt, k) }));
