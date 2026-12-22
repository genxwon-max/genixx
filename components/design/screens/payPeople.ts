import type { TrackId } from "@/lib/examCatalog";
import type { TicketUse } from "@/lib/ticketStore";
import { payProducts, untilDate, type PayProduct } from "./shopItems";
import { flowWallets } from "./studentFlow";

/**
 * 디자인 20의 학생 둘과 남은 이용권 — 보호자 결제 화면과 학생 「진단 접수」가 같은 값을 읽는다.
 * 결제하면 늘고 접수하면 준다. 저장하지 않으므로 새로 고치면 처음 값으로 돌아간다.
 */
/** 한 번에 산 이용권 한 묶음 — 묶음마다 이용 기한이 다르다 */
export type LotKind = "ticket" | "study" | "counsel";
export type Lot = { kind: LotKind; count: number; until: string };
export type Student = { id: string; name: string; grade: string; track: TrackId; lots: Lot[]; used: TicketUse[] };

export const students: Student[] = [
  {
    id: "seojun",
    name: "이서준",
    grade: "초등 4학년",
    track: "e4",
    lots: [
      { kind: "ticket", count: 3, until: untilDate("2026-12-18", 12) },
      { kind: "counsel", count: 1, until: untilDate("2026-12-20", 12) },
    ],
    used: flowWallets.appliedPaid.used,
  },
  {
    id: "seoyeon",
    name: "이서연",
    grade: "초등 6학년",
    track: "e6",
    lots: [],
    used: [],
  },
];

/** 예시의 오늘 */
export const TODAY = "2026-12-22";

/** 남은 묶음 — 기한이 먼저 끝나는 것부터 */
export const lotsOf = (s: Student, kind: LotKind) =>
  s.lots.filter((l) => l.kind === kind && l.count > 0).sort((a, b) => a.until.localeCompare(b.until));
export const leftOf = (s: Student, kind: LotKind) => lotsOf(s, kind).reduce((sum, l) => sum + l.count, 0);

/** 고른 학생과 산 상품 — 주소로 바로 열면 이 처음 값이 보인다 */
const order = { picked: ["seojun"], product: "PRD-0003", camp: "" };

export const pickStudents = (ids: string[]) => {
  order.picked = ids;
};
export const pickedStudents = () => students.filter((s) => order.picked.includes(s.id));
export const paidProduct = (): PayProduct => payProducts.find((p) => p.id === order.product)!;
/** 상품에 더해 함께 결제한 캠프 */
export const paidCamp = (): PayProduct | null => payProducts.find((p) => p.id === order.camp) ?? null;

/** 결제 — 고른 학생마다 상품의 구성만큼 이용권이 는다 */
export const payFor = (p: PayProduct, camp: PayProduct | null) => {
  order.product = p.id;
  order.camp = camp?.id ?? "";
  for (const s of pickedStudents()) {
    const until = untilDate(TODAY, p.months ?? 12);
    for (const kind of ["ticket", "study", "counsel"] as const) {
      if (p[kind] > 0) s.lots = [...s.lots, { kind, count: p[kind], until }];
    }
  }
};

/** 접수 — 응시권 한 회를 쓴다. 기한이 먼저 끝나는 묶음에서 뺀다 */
export const applyWith = (s: Student, round: string) => {
  const first = lotsOf(s, "ticket")[0];
  s.lots = s.lots.map((l) => (l === first ? { ...l, count: l.count - 1 } : l));
  s.used = [...s.used, { round, track: s.track, tier: "paid", at: "2026-12-22T01:00:00.000Z" }];
};
