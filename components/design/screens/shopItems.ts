/**
 * 디자인 20 상품표 — 보호자 결제 화면과 콘솔 상품 관리가 같은 표를 읽는다(2026-12-22 사용자가 준 상품 구성).
 *
 * 패키지에 든 상담은 낱개보다 싸다 — 온라인 89,000원 · 오프라인 150,000원을 더한 값이다.
 * 이용권은 결제일부터 12개월 안에 쓴다(2026-12-22 요청). 날이 정해진 캠프에는 이용 기간이 없다. 가격이 null인 상품은 「가격 미정」으로 그리고 결제를 막는다.
 */

export type PayKind = "ticket" | "package" | "study" | "counsel" | "camp";
export type CounselMode = "online" | "offline";

export const payKinds: { id: PayKind; label: string }[] = [
  { id: "ticket", label: "응시권" },
  { id: "package", label: "패키지" },
  { id: "study", label: "맞춤학습" },
  { id: "counsel", label: "상담" },
  { id: "camp", label: "캠프" },
];
export const kindLabel = (k: PayKind) => payKinds.find((x) => x.id === k)!.label;
export const modeLabel: Record<CounselMode, string> = { online: "온라인", offline: "오프라인" };

export type PayState = "draft" | "selling" | "hidden" | "ended";
export const stateLabel: Record<PayState, string> = {
  draft: "작성 중",
  selling: "판매중",
  hidden: "숨김",
  ended: "판매 종료",
};

/** 캠프 — 회수로 주는 이용권이 아니라 정해진 날 · 정해진 곳에 간다 */
export type Camp = {
  place: string;
  /** 시작일 — 2027-01-22. 비어 있으면 일정 미정 */
  start: string;
  /** 몇 박 — 0이면 당일 */
  nights: number | null;
  seats: number | null;
};

export type PayProduct = {
  id: string;
  kind: PayKind;
  name: string;
  /** 결제하면 학생 한 명에게 주는 것 — 회수 */
  ticket: number;
  study: number;
  /** 상담 한 회는 1시간 */
  counsel: number;
  mode: CounselMode | null;
  price: number | null;
  /** 이용 기간(개월) — 결제일부터 */
  months: number | null;
  state: PayState;
  camp?: Camp;
};

export const payProducts: PayProduct[] = [
  { id: "PRD-0002", kind: "ticket", name: "응시권 1회", ticket: 1, study: 0, counsel: 0, mode: null, price: 50000, months: 12, state: "selling" },
  { id: "PRD-0003", kind: "ticket", name: "응시권 4회", ticket: 4, study: 0, counsel: 0, mode: null, price: 100000, months: 12, state: "selling" },
  { id: "PRD-0004", kind: "package", name: "4회권 + 맞춤학습", ticket: 4, study: 10, counsel: 0, mode: null, price: 105000, months: 12, state: "selling" },
  { id: "PRD-0005", kind: "package", name: "4회권 + 온라인 상담", ticket: 4, study: 0, counsel: 1, mode: "online", price: 189000, months: 12, state: "selling" },
  { id: "PRD-0006", kind: "package", name: "4회권 + 오프라인 상담", ticket: 4, study: 0, counsel: 1, mode: "offline", price: 250000, months: 12, state: "selling" },
  { id: "PRD-0007", kind: "package", name: "4회권 + 온라인 상담 + 맞춤학습", ticket: 4, study: 10, counsel: 1, mode: "online", price: 198000, months: 12, state: "selling" },
  { id: "PRD-0008", kind: "package", name: "4회권 + 오프라인 상담 + 맞춤학습", ticket: 4, study: 10, counsel: 1, mode: "offline", price: 259000, months: 12, state: "selling" },
  { id: "PRD-0009", kind: "study", name: "맞춤학습 15회", ticket: 0, study: 15, counsel: 0, mode: null, price: 10000, months: 12, state: "selling" },
  { id: "PRD-0010", kind: "counsel", name: "온라인 상담 1시간", ticket: 0, study: 0, counsel: 1, mode: "online", price: 100000, months: 12, state: "selling" },
  { id: "PRD-0011", kind: "counsel", name: "오프라인 상담 1시간", ticket: 0, study: 0, counsel: 1, mode: "offline", price: 200000, months: 12, state: "selling" },
  /* 캠프 — 가격은 받지 못했다. 일정 · 장소 · 정원은 자리를 보이려고 적은 예시 */
  { id: "PRD-0012", kind: "camp", name: "모두의재능 캠프", ticket: 0, study: 0, counsel: 0, mode: null, price: null, months: null, state: "draft", camp: { place: "경기 가평(예시)", start: "2027-01-22", nights: 2, seats: 30 } },
];

export const won = (v: number | null) => (v === null ? "가격 미정" : `${v.toLocaleString("ko-KR")}원`);

type Parts = Pick<PayProduct, "ticket" | "study" | "counsel" | "mode">;

/** 구성을 글로 — 「응시권 4회」 「상담 1회(1시간 · 온라인)」 */
export function partsOf(p: Parts): string[] {
  return [
    p.ticket > 0 && `응시권 ${p.ticket}회`,
    p.study > 0 && `맞춤학습 ${p.study}회`,
    p.counsel > 0 && `상담 ${p.counsel}회(1시간${p.mode ? ` · ${modeLabel[p.mode]}` : ""})`,
  ].filter((x): x is string => !!x);
}

export const stayLabel = (nights: number) => (nights === 0 ? "당일" : `${nights}박 ${nights + 1}일`);

/** 이용 기한 — 결제한 날에서 그 개월 뒤 같은 날까지. 같은 날이 없는 달이면 그 달 마지막 날 */
export function untilDate(paidOn: string, months: number): string {
  const [y, m, d] = paidOn.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}
export const dot = (iso: string) => iso.replace(/-/g, ".");

/** 캠프 일정 — 「2027.01.22(금) – 01.24(일) · 2박 3일」 */
export function campDates(c: Camp): string {
  if (!c.start || c.nights === null) return "일정 미정";
  const day = (add: number) => {
    const d = new Date(`${c.start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + add);
    return { iso: d.toISOString().slice(0, 10).replace(/-/g, "."), week: "일월화수목금토"[d.getUTCDay()] };
  };
  const from = day(0);
  const till = day(c.nights);
  const same = from.iso.slice(0, 4) === till.iso.slice(0, 4);
  const range = c.nights === 0 ? "" : ` – ${same ? till.iso.slice(5) : till.iso}(${till.week})`;
  return `${from.iso}(${from.week})${range} · ${stayLabel(c.nights)}`;
}

/** 목록 한 줄 — 캠프는 일정과 장소, 나머지는 구성 */
export const describe = (p: PayProduct) =>
  p.camp ? `${campDates(p.camp)} · ${p.camp.place || "장소 미정"}` : partsOf(p).join(" + ");

/** 따로 살 때의 값 — 같은 회수의 낱개 상품이 하나라도 없으면 null */
export function separatePrice(p: Parts): number | null {
  const single = (kind: PayKind, ok: (x: PayProduct) => boolean) =>
    payProducts.find((x) => x.kind === kind && ok(x))?.price ?? null;
  const prices = [
    p.ticket > 0 ? single("ticket", (x) => x.ticket === p.ticket) : 0,
    p.study > 0 ? single("study", (x) => x.study === p.study) : 0,
    p.counsel > 0 ? single("counsel", (x) => x.counsel === p.counsel && x.mode === p.mode) : 0,
  ];
  return prices.reduce<number | null>((sum, v) => (sum === null || v === null ? null : sum + v), 0);
}
