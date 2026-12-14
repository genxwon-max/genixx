/**
 * 디자인 16 — 리포트를 「섹션」으로 나누고 쪽에 놓는 시안의 틀(2026-12-12 요청).
 *
 *   섹션 템플릿  리포트를 이루는 조각 하나. 종류(글 · 가로 막대 · 육각형 …)와 제목 · 글꼴 · 크기 · 항목을 든다
 *   쪽           A4 한 장. 섹션을 12칸 너비 위에 **차례대로** 놓는다
 *
 * ── 세로 자리는 저장하지 않는다 ──
 * 글 길이가 학생마다 달라 세로 자리를 굳히면 겹치거나 빈다. 차례 · 왼쪽 칸 · 너비만 들고 있고,
 * 세로 자리는 위에서부터 채워 셈한다(pack). 앞 섹션이 길어지면 뒤가 저절로 밀린다.
 *
 * 템플릿과 쪽의 값은 ./reportSections.ts에 있다.
 */

export type Kind =
  | "heading"
  | "subject"
  | "text"
  | "list"
  | "hbar"
  | "barsText"
  | "vbar"
  | "radar"
  | "dots"
  | "heat"
  | "chips"
  | "table"
  | "cards"
  | "steps"
  | "branch"
  | "circles"
  | "quad"
  | "item"
  | "info"
  | "image"
  | "space";

export type FontId = "gothic" | "myeongjo" | "noto" | "batang";
export type Box = "none" | "line" | "beige" | "gold" | "navy" | "bar";
export type ColorId = "navy" | "blue" | "teal" | "gold" | "ink" | "green" | "yellow" | "sky" | "orange";

/**
 * 항목 한 줄 — 무슨 칸을 쓰는지는 종류마다 다르다(rowFields).
 * key = 리포트에 들어갈 학생 값, by = AI 섹션에서 이 항목만 다르게 채울 때(변하지 않음 · 학생 답안)
 */
export type Row = Record<string, string | number | undefined>;

export type Opt = {
  /** 막대 색 · 강조 색 */
  color?: ColorId;
  /** 숫자를 적는다 */
  value?: boolean;
  /** 기준선(발달 상한)을 그린다 */
  ref?: boolean;
  /** 막대를 열 칸으로 나눈다 */
  seg?: boolean;
  /** 색 설명을 단다 */
  legend?: boolean;
  /** 한 줄에 몇 개 */
  per?: number;
  /** 목록 앞 표시 */
  mark?: "번호" | "점" | "없음";
  /** 표 머리 줄 */
  head?: boolean;
  /** 표 첫 칸을 진하게 */
  key?: boolean;
  /** 사진 맞춤 */
  fit?: "맞추기" | "채우기";
};

export type Sec = {
  name: string;
  kind: Kind;
  part: string;
  showTitle: boolean;
  title: string;
  titlePt: number;
  titleFont: FontId;
  titleColor: ColorId;
  /** 제목 아래 선 */
  titleLine: boolean;
  bodyPt: number;
  bodyFont: FontId;
  lh: number;
  align: "left" | "center" | "right";
  box: Box;
  text: string;
  note: string;
  /** 글을 누가 쓰나 — AI면 text · rows · cells의 글은 **예시**이고 리포트마다 AI가 새로 쓴다(./reportAi.ts) */
  mode: "고정" | "AI";
  /** AI가 써야 할 내용 */
  ask: string;
  /** 쪽 제목의 제목까지 AI가 쓴다 */
  titleAi?: boolean;
  /** 글 하나의 최대 글자 수 */
  max: number;
  /** 값을 어디서 가져오나 — 항목마다 무엇이 들어가는지는 row.key(./reportData.ts) */
  src: string;
  rows: Row[];
  cols: string[];
  widths: number[];
  cells: string[][];
  /** 표의 칸마다 무엇으로 채우나 — 학생 값 이름 · AI 생성 · 변하지 않음 */
  colBy: string[];
  opt: Opt;
  /** 사진 */
  img: string;
  /** 처음 놓을 때 너비(12칸) · 높이(px, 없으면 내용에 맞춤) */
  w: number;
  h?: number;
};

export type Tpl = Sec & { id: string };

/** 쪽에 놓인 섹션 하나 */
export type Placed = {
  uid: string;
  tpl: string;
  x: number;
  w: number;
  h?: number;
  /** 새 줄에서 시작 */
  br?: boolean;
  /** 넣는 조건 */
  when?: string;
  /** 이 자리에서만 바꾼 값 */
  over?: Partial<Sec>;
};

export type Page = {
  id: string;
  name: string;
  /** 머리글 왼쪽 금색 글자 */
  mark: string;
  head: boolean;
  foot: boolean;
  bg: "white" | "navy";
  items: Placed[];
};

/* ───────── 종이 ───────── */

export const PAPER = { w: 794, h: 1123, left: 53, top: 76, bottom: 60, gap: 18, gutter: 24 };
export const INNER_W = PAPER.w - PAPER.left * 2;
export const INNER_H = PAPER.h - PAPER.top - PAPER.bottom;
export const COL = (INNER_W + PAPER.gutter) / 12;
export const widthOf = (w: number) => w * COL - PAPER.gutter;

export type Pos = { x: number; y: number; w: number; h: number };

/** 차례대로 빈 자리에 채운다 — 새 줄 표시가 있으면 지금까지의 맨 아래에서 시작한다 */
export function pack(items: Placed[], heightOf: (p: Placed) => number) {
  const bottoms = Array<number>(12).fill(0);
  const pos: Record<string, Pos> = {};
  let floor = 0;
  let end = 0;
  for (const it of items) {
    if (it.br) floor = Math.max(...bottoms);
    const y = Math.max(floor, ...bottoms.slice(it.x, it.x + it.w));
    const h = heightOf(it);
    for (let c = it.x; c < it.x + it.w; c++) bottoms[c] = y + h + PAPER.gap;
    pos[it.uid] = { x: it.x * COL, y, w: widthOf(it.w), h };
    end = Math.max(end, y + h);
  }
  return { pos, end };
}

/* ───────── 고를 수 있는 값 ───────── */

export const palette: Record<ColorId, { label: string; hex: string; soft: string }> = {
  navy: { label: "남색", hex: "#1f3864", soft: "#e8ecf5" },
  blue: { label: "파랑", hex: "#2e75b6", soft: "#e3eef8" },
  teal: { label: "청록", hex: "#2a8080", soft: "#e6f0ee" },
  gold: { label: "금색", hex: "#a9812f", soft: "#f3ead3" },
  ink: { label: "검정", hex: "#1b1b1b", soft: "#f0f0f0" },
  green: { label: "연두", hex: "#3e7d3a", soft: "#dfeedb" },
  yellow: { label: "노랑", hex: "#a88415", soft: "#fdf2cf" },
  sky: { label: "하늘", hex: "#1f5f8b", soft: "#d4e6f0" },
  orange: { label: "주황", hex: "#b4632a", soft: "#fbe9d7" },
};
export const hexOf = (c: unknown, or: ColorId = "navy") => palette[(c as ColorId) in palette ? (c as ColorId) : or];

export const fonts: { id: FontId; label: string; css: string }[] = [
  { id: "gothic", label: "나눔고딕", css: "var(--rp-gothic), 'Malgun Gothic', sans-serif" },
  { id: "myeongjo", label: "나눔명조", css: "var(--rp-myeongjo), Batang, serif" },
  { id: "noto", label: "본고딕", css: "var(--rp-noto), 'Malgun Gothic', sans-serif" },
  { id: "batang", label: "고운바탕", css: "var(--rp-batang), Batang, serif" },
];
export const fontCss = (id: FontId) => fonts.find((f) => f.id === id)!.css;

export const boxes: { id: Box; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "line", label: "테두리" },
  { id: "beige", label: "베이지" },
  { id: "gold", label: "금색" },
  { id: "navy", label: "남색" },
  { id: "bar", label: "왼쪽 줄" },
];

export const whens = [
  "항상",
  "국어를 본 학생만",
  "수학을 본 학생만",
  "과학을 본 학생만",
  "설문에 답한 학생만",
  "보완 과제가 있을 때만",
];

/** 글에 끼워 넣는 값 — 리포트를 만들 때 학생 값으로 바뀐다 */
export const vars: Record<string, string> = {
  학생코드: "7K4M-Q2XN",
  학년: "초등 6학년",
  응시일: "2026-12-05",
  발행일: "2026-12-12",
  검사지: "5·6학년용 45문항",
};

export const kinds: { id: Kind; label: string; group: string; rowName?: string }[] = [
  { id: "heading", label: "쪽 제목", group: "글" },
  { id: "subject", label: "교과 제목", group: "글", rowName: "점수" },
  { id: "text", label: "글", group: "글" },
  { id: "list", label: "목록", group: "글", rowName: "줄" },
  { id: "hbar", label: "가로 막대 그래프", group: "그래프", rowName: "막대" },
  { id: "barsText", label: "막대 + 설명", group: "그래프", rowName: "영역" },
  { id: "vbar", label: "세로 막대 그래프", group: "그래프", rowName: "막대" },
  { id: "radar", label: "육각형 그래프", group: "그래프", rowName: "꼭짓점" },
  { id: "dots", label: "점 비교 그래프", group: "그래프", rowName: "줄" },
  { id: "heat", label: "색 표", group: "그래프" },
  { id: "chips", label: "문항 분포", group: "그래프", rowName: "교과" },
  { id: "table", label: "표", group: "표 · 상자" },
  { id: "cards", label: "카드 묶음", group: "표 · 상자", rowName: "카드" },
  { id: "steps", label: "순서", group: "표 · 상자", rowName: "단계" },
  { id: "quad", label: "색 상자 묶음", group: "표 · 상자", rowName: "상자" },
  { id: "item", label: "대표 문항", group: "표 · 상자", rowName: "칸" },
  { id: "info", label: "정보 칸", group: "표 · 상자", rowName: "칸" },
  { id: "branch", label: "갈래 그림", group: "그림", rowName: "갈래" },
  { id: "circles", label: "원 관계 그림", group: "그림", rowName: "원" },
  { id: "image", label: "이미지", group: "그림" },
  { id: "space", label: "빈칸", group: "그림" },
];
export const kindOf = (k: Kind) => kinds.find((x) => x.id === k)!;

/** 항목 표의 칸 — 종류마다 쓰는 것만 */
export type Field = { k: string; label: string; type: "text" | "num" | "long" | "color" };
const T = (k: string, label: string): Field => ({ k, label, type: "text" });
const N = (k: string, label: string): Field => ({ k, label, type: "num" });
const L = (k: string, label: string): Field => ({ k, label, type: "long" });
const C: Field = { k: "c", label: "색", type: "color" };
export const rowFields: Partial<Record<Kind, Field[]>> = {
  subject: [T("t", "이름"), T("v", "값"), T("s", "뒤 글자")],
  list: [T("t", "굵은 글"), T("n", "문항 번호"), L("d", "글")],
  hbar: [T("t", "이름"), N("v", "값"), N("max", "최대"), N("ref", "기준선"), T("u", "단위"), T("s", "오른쪽 글")],
  barsText: [T("t", "이름"), N("v", "값"), N("ref", "기준선"), L("d", "설명")],
  vbar: [T("t", "이름"), N("v", "값"), N("max", "최대"), N("ref", "기준선")],
  radar: [T("t", "이름"), N("v", "값"), N("ref", "기준선")],
  dots: [T("t", "이름"), N("v", "학생"), N("ref", "보호자")],
  chips: [
    T("t", "교과"),
    T("a", "성취 문항"),
    T("p", "부분 성취"),
    T("b", "보완 과제"),
    T("x", "교차 문항"),
    T("y", "사고 과정 발현"),
    T("z", "사고 과정 보완"),
  ],
  cards: [T("s", "작은 글"), T("t", "제목"), T("g", "꼬리표"), C, L("d", "글")],
  steps: [T("t", "이름"), L("d", "글")],
  quad: [T("s", "작은 글"), T("t", "제목"), T("d", "문항 번호"), C],
  item: [T("t", "이름"), L("d", "글")],
  info: [T("t", "이름"), T("d", "값")],
  branch: [T("t", "이름"), T("d", "글"), C],
  circles: [T("t", "이름"), T("v", "큰 글"), T("d", "작은 글"), C],
};

/** 높이를 스스로 정하지 못하는 종류 — 놓을 때 정해 둔 높이로 그린다 */
export const drawn: Kind[] = ["vbar", "radar", "dots", "circles", "image", "space"];
