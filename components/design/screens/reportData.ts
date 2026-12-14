/**
 * 디자인 16 — 리포트에 들어가는 학생 값의 목록(2026-12-12 요청: 「꼭짓점 값은 예시인지, 해석 템플릿은
 * 어떤 값이 들어가야 하는지 아는지」).
 *
 * 화면에 보이는 숫자는 모두 예시다. 리포트를 만들 때 무엇으로 바뀌는지는 항목마다 고른 **들어갈 값**이
 * 정한다. 이름이 우연히 같아서 맞는 것이 아니라, 항목이 아래 목록의 하나를 가리킨다(row.key).
 * 표는 줄 수가 학생마다 달라 줄이 아니라 칸이 가리킨다(sec.colBy).
 */

import { rowFields, type Kind, type Row, type Sec, type Tpl } from "./reportLayout";

export const DIRECT = "직접 입력";
/** 표의 칸 · 항목의 글을 채우는 두 가지 — 나머지는 학생 값이다 */
export const BY_AI = "AI 생성";
export const BY_FIXED = "변하지 않음";

type Value = { id: string; t: string; ex: Row };
type Source = {
  id: string;
  /** 항목 하나에 함께 들어가는 것 */
  goes: string;
  /** 새로 채울 때 쓰는 앞쪽 몇 개 */
  main: number;
  values: Value[];
  /** 표의 칸에 넣을 수 있는 값 */
  cols: string[];
};

const areas = ["언어-기호", "수리-논리", "공간-시각", "자연-생태", "음향-리듬", "신체-운동", "자기-성찰", "사회-관계"];
const subjects = ["국어", "수학", "과학"];
const types = ["선택형·연결형", "서술형", "논술형"];

export const sourceList: Source[] = [
  {
    id: "재능 영역별 점수",
    goes: "점수와 발달 상한",
    main: 6,
    values: areas.map((t, i) => ({ id: `${t} 점수`, t, ex: { v: [6.2, 5.4, 3.5, 5.8, 4.6, 5.1, 4.8, 5][i], max: 10, ref: 7 } })),
    cols: ["영역 이름", "영역 점수", "발달 상한", "사고 과정 득점", "재능 판정"],
  },
  {
    id: "교과별 득점",
    goes: "득점과 만점",
    main: 3,
    values: [
      ...subjects.map((t, i) => ({ id: `${t} 득점`, t, ex: { v: [20, 30, 35][i], max: [34, 48, 62][i], u: "점" } })),
      ...subjects.map((t, i) => ({ id: `${t} 10점 환산`, t, ex: { v: [5.9, 6.3, 5.6][i], max: 10 } })),
      ...subjects.map((t, i) => ({ id: `${t} 점수 반영 문항`, t, ex: { v: [10, 16, 19][i] } })),
    ],
    cols: ["교과 이름", "득점", "만점", "10점 환산"],
  },
  {
    id: "문항 유형별 결과",
    goes: "정답 문항 수와 전체 문항 수",
    main: 3,
    values: ["전체", ...subjects].flatMap((s) =>
      types.map((t, i) => ({ id: `${s} ${t} 정답 문항`, t, ex: { v: [18, 5, 3][i], max: [21, 9, 11][i], u: "문항" } })),
    ),
    cols: ["문항 유형", "정답 문항 수", "전체 문항 수"],
  },
  {
    id: "문항별 채점 결과",
    goes: "문항 번호 또는 득점",
    main: 3,
    values: [
      ...subjects.map((t) => ({ id: `${t} 문항 분포`, t, ex: { a: "1,2,3" } })),
      ...subjects.flatMap((s) => areas.slice(0, 4).map((t) => ({ id: `${s} ${t} 사고 과정`, t, ex: { v: 1, max: 5, u: "점" } }))),
      ...["정답이고 사고 과정 발현", "정답이고 사고 과정 보완", "정답과 사고 과정 보완", "일부 정답"].map((t) => ({
        id: `${t} 문항`,
        t,
        ex: { d: "1,2,3" },
      })),
    ],
    cols: [
      "문항 번호",
      "교과와 유형",
      "유형과 영역",
      "과제 내용",
      "재능 판정",
      "학력 판정",
      "교과 이름",
      "성취 문항",
      "보완 과제 문항",
    ],
  },
  {
    id: "학생 · 보호자 설문",
    goes: "학생 응답과 보호자 응답",
    main: 5,
    values: [
      ...["언어-기호", "수리-논리", "공간-시각", "자연-생태", "자기-성찰"].map((t, i) => ({
        id: `${t} 응답`,
        t,
        ex: { v: [3, 2.4, 3.6, 2.8, 2.5][i], ref: [2.6, 3, 3.4, 2.8, 2.2][i], max: 4 },
      })),
      ...["실행 · 주의 · 메타인지", "과제헌신 · 호기심", "기질 · 웰빙"].map((t) => ({
        id: `${t} 판정`,
        t,
        ex: { g: "자주 나타남" },
      })),
    ],
    cols: ["영역 이름", "학생 응답", "보호자 응답", "특성 이름", "특성 판정"],
  },
  {
    id: "응시 정보",
    goes: "응시 정보",
    main: 4,
    values: ["학생코드", "학년", "검사지", "시행일", "발행일"].map((t) => ({ id: t, t, ex: { d: t } })),
    cols: ["학생코드", "학년", "시행일"],
  },
  {
    id: "세 축 요약",
    goes: "대표 값",
    main: 3,
    values: ["재능", "학습 특성", "학력"].map((t) => ({ id: `${t} 요약`, t, ex: { v: "" } })),
    cols: [],
  },
];
export const sources = [DIRECT, ...sourceList.map((x) => x.id)];
export const sourceOf = (id: string) => sourceList.find((x) => x.id === id);

/** 값을 가져올 수 있는 종류 */
export const charts: Kind[] = [
  "hbar",
  "barsText",
  "vbar",
  "radar",
  "dots",
  "heat",
  "chips",
  "table",
  "subject",
  "info",
  "quad",
  "cards",
  "circles",
];
/** 항목마다 「들어갈 값」을 고르는 종류 — 색 표는 통째로, 표는 칸마다 정해진다 */
const perRow: Kind[] = charts.filter((k) => k !== "heat" && k !== "table");
export const binds = (sec: Sec) => sec.src !== DIRECT && perRow.includes(sec.kind);

/** 리포트를 만들 때 학생 값으로 바뀌는 칸 */
const live: Partial<Record<Kind, string[]>> = {
  chips: ["a", "p", "b", "x", "y", "z"],
  quad: ["d"],
  cards: ["g"],
  subject: ["v"],
  info: ["d"],
  circles: ["v", "d"],
};
export const isLive = (k: Kind, field: string, type: string) => type === "num" || (live[k] ?? []).includes(field);

/** 들어갈 값을 고르지 않은 항목 수 */
export const unbound = (sec: Sec) => {
  if (!binds(sec)) return 0;
  const values = sourceOf(sec.src)!.values;
  return sec.rows.filter((r) => !values.some((v) => v.id === r.key)).length;
};

/** 고른 값으로 항목을 통째로 채운다 — 숫자만 있는 그래프에서 쓴다 */
export const fillable: Kind[] = ["hbar", "barsText", "vbar", "radar", "dots"];
export const rowsFrom = (kind: Kind, src: string): Row[] => {
  const s = sourceOf(src);
  if (!s) return [];
  const used = ["u", ...rowFields[kind]!.map((f) => f.k)];
  return s.values
    .slice(0, s.main)
    .map((v) => ({ t: v.t, key: v.id, ...Object.fromEntries(Object.entries(v.ex).filter(([k]) => used.includes(k))) }));
};
/** 그래프로 그릴 숫자가 있는 값 */
export const sourcesFor = (kind: Kind) =>
  sourceList.filter((s) =>
    s.values.slice(0, s.main).every((v) => typeof v.ex.v === "number" && (kind !== "dots" || v.ex.ref != null)),
  );

/* ───────── 처음 있는 템플릿에 들어갈 값 달기 ───────── */

const subjectOf: Record<string, string> = { k: "국어", m: "수학", n: "과학" };
const quads = sourceOf("문항별 채점 결과")!.values.slice(-4);

function keyOf(tpl: Tpl, r: Row, i: number) {
  const s = subjectOf[tpl.id.split("-")[0]];
  switch (tpl.src) {
    case "재능 영역별 점수":
      return `${r.t} 점수`;
    case "교과별 득점":
      return tpl.kind === "subject" ? `${s} ${r.t}` : `${r.t} ${tpl.kind === "vbar" ? "10점 환산" : "득점"}`;
    case "문항 유형별 결과":
      return `${s ?? "전체"} ${r.t} 정답 문항`;
    case "문항별 채점 결과":
      return tpl.kind === "chips" ? `${r.t} 문항 분포` : tpl.kind === "quad" ? quads[i].id : `${s} ${r.t} 사고 과정`;
    case "학생 · 보호자 설문":
      return `${r.t} ${tpl.kind === "cards" ? "판정" : "응답"}`;
    case "세 축 요약":
      return `${r.t} 요약`;
    default:
      return r.t === "응시자" ? "학생코드" : String(r.t);
  }
}

const colBy: Record<string, string[]> = {
  "s-table": ["영역 이름", "영역 점수", "발달 상한", "사고 과정 득점", "재능 판정"],
  "e-trait": ["특성 이름", "특성 판정"],
  "a-sum": ["교과 이름", "성취 문항", "보완 과제 문항", BY_AI],
  "c-table": ["문항 번호", "교과와 유형", "과제 내용", "재능 판정", "학력 판정", BY_AI],
  "h-plan": [BY_FIXED, BY_AI, BY_AI, BY_AI, BY_FIXED],
  ...Object.fromEntries(["k", "m", "n"].map((s) => [`${s}-plan`, [BY_FIXED, BY_AI]])),
  ...Object.fromEntries(
    ["k", "m", "n"].map((s) => [`z-${s}`, ["문항 번호", "유형과 영역", "과제 내용", "재능 판정", "학력 판정", BY_AI, BY_AI]]),
  ),
};

export function bind(tpl: Tpl): Tpl {
  const rows = binds(tpl) ? tpl.rows.map((r, i) => ({ ...r, key: keyOf(tpl, r, i) })) : tpl.rows;
  return { ...tpl, rows, colBy: colBy[tpl.id] ?? tpl.cols.map(() => (tpl.mode === "AI" ? BY_AI : BY_FIXED)) };
}
