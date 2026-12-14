import type { Col } from "@/components/admin2/DataTable";

/**
 * design12 목록 오른쪽 끝의 두 칸 — 일시(만든 때) · 수정일시(2026-12-08 사용자 요청).
 * 실제 문항 목록(app/(admin2)/admin2/items/dateCols.tsx)과 같은 이름 · 폭 · 글꼴.
 */
const rnd = (n: number) => {
  const x = Math.sin(n * 78.233 + 1.7) * 43758.5453;
  return x - Math.floor(x);
};
const two = (n: number) => String(n).padStart(2, "0");
const time = (seed: number) =>
  `${two(9 + Math.floor(rnd(seed) * 9))}:${two(Math.floor(rnd(seed + 1) * 60))}`;

/** 수정한 날(YYYY-MM-DD)에서 일시 · 수정일시를 만든다 — 일시는 그보다 0~40일 앞 */
export function stamps(updated: string, seed: number) {
  const d = new Date(`${updated}T00:00:00`);
  const back = Math.floor(rnd(seed + 7) * 41);
  const c = new Date(d.getTime() - back * 86400000);
  const day = (x: Date) => `${x.getFullYear()}-${two(x.getMonth() + 1)}-${two(x.getDate())}`;
  return {
    createdAt: `${day(c)} ${time(seed + 3)}`,
    updatedAt: `${updated} ${back === 0 ? time(seed + 3) : time(seed + 5)}`,
  };
}

const cell = (v: string) => <span className="a2-mono a2-t-sm text-(--a2-ink-3)">{v || "—"}</span>;

export function dateCols<T extends { createdAt: string; updatedAt: string }>(): Col<T>[] {
  return [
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
}
