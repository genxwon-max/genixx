import type { ItemDraft } from "@/lib/itemStore";
import type { Col } from "@/components/admin2/DataTable";

/**
 * 문항 목록 오른쪽 끝의 두 칸 — 일시(만든 때) · 수정일시(2026-12-01 사용자 요청, 지금은 /design8 시안만).
 *
 * 문항 출제 · 문항 검수 · 문항 은행이 함께 쓴다. 세 화면의 이름과 차례가 갈리지 않게 한 곳에 둔다.
 */
const cell = (v: string) => <span className="a2-mono a2-t-sm text-(--a2-ink-3)">{v || "—"}</span>;

export const dateCols: Col<ItemDraft>[] = [
  {
    key: "createdAt",
    head: "일시",
    width: "8.5rem",
    nowrap: true,
    value: (r) => r.createdAt,
    cell: (r) => cell(r.createdAt),
  },
  {
    key: "updatedAt",
    head: "수정일시",
    width: "8.5rem",
    nowrap: true,
    value: (r) => r.updatedAt,
    cell: (r) => cell(r.updatedAt),
  },
];

/**
 * 시안의 칸 — 숨겨 둔 「구성」(독립 · 세트)을 목록에 펴고, 이미 있는 날짜 칸을 걷은 뒤 두 칸을 맨 오른쪽에 세운다.
 * 「구성」 칸은 세 목록이 이미 들고 있다(검색 · 내려받기에만 쓰던 detail 칸).
 */
export const withFormAndDates = (cols: Col<ItemDraft>[]) => [
  ...cols
    .filter((c) => c.key !== "createdAt" && c.key !== "updatedAt")
    .map((c) => (c.key === "form" ? { ...c, detail: false } : c)),
  ...dateCols,
];
