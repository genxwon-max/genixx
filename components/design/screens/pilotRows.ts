/**
 * design9 목록 두 개(회원 채점 · 리포트 승인)에 채우는 예시 줄 — 2026-12-03 「데이터가 100개 이상이라고
 * 가정하고」(사용자 요청).
 *
 * 줄은 정해 둔 씨앗으로 만든다. 서버와 브라우저가 같은 줄을 그려야 하므로 Math.random을 쓰지 않는다.
 * 날짜도 로캘을 거치지 않고 글자로 만든다. 오늘은 2026-10-12 10:00이다.
 */

export const NOW = "2026-10-12 10:00";

/** 씨앗이 같으면 늘 같은 수를 내는 난수 */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const pad = (v: number) => String(v).padStart(2, "0");
const parse = (t: string) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10), +t.slice(11, 13), +t.slice(14, 16));
const fmt = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};
const MIN = 60_000;
const DAY = 86_400_000;

/** 날짜 칸 거르개 — 오늘 · 최근 7일 · 최근 30일 */
export const periodOptions = [
  { value: "1", label: "오늘" },
  { value: "7", label: "최근 7일" },
  { value: "30", label: "최근 30일" },
];
export const inPeriod = (at: string | null, days: string) =>
  !!at && parse(NOW) - parse(at) < (days === "1" ? parse(NOW) - parse(`${NOW.slice(0, 10)} 00:00`) + 1 : +days * DAY);

export const rounds = ["2026 파일럿 3회차", "2026 파일럿 2회차", "2026 파일럿 1회차"];
const grades = ["초3", "초4", "초5", "초6", "중1", "중2"];
const subjects = ["국어", "수학", "과학"];
export const graders = ["서민정", "김도윤", "이하은"];

/* ───────────────────────── 회원 채점 ───────────────────────── */

export type GradeRow = {
  key: string;
  seat: string;
  /** 학생 이름 · 접속코드 — 최상위 관리자의 목록에 적는다(2026-12-04 요청) */
  name: string;
  code: string;
  grade: string;
  round: string;
  /** 확신도 0.75 미만 문항 — 과목마다 몇 개 */
  low: Record<string, number>;
  count: number;
  min: number;
  done: number;
  /** 답안지가 만들어진 때 — 학생이 최종 제출한 때 */
  created: string;
  /** 마지막으로 점수를 넣은 때 */
  lastAt: string | null;
  grader: string | null;
};

const family = ["김", "이", "박", "최", "정", "강", "조", "윤", "장", "임", "한", "오", "서", "신", "권"];
const given = ["하늘", "서준", "지우", "서연", "도윤", "하은", "민준", "수아", "예준", "지아", "시우", "유나", "주원", "채원", "건우", "다은", "현우", "소율", "우진", "나은"];
/* 접속코드 — 헷갈리는 글자(0 · O · 1 · I · L)는 쓰지 않는다 */
const codeChars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const nameOf = (r: () => number) => family[Math.floor(r() * family.length)] + given[Math.floor(r() * given.length)];
const codeOf = (r: () => number) => Array.from({ length: 8 }, () => codeChars[Math.floor(r() * codeChars.length)]).join("");

function gradeRows(): GradeRow[] {
  const r = rng(412);
  const out: GradeRow[] = [];
  for (let i = 0; i < 136; i++) {
    const seat = i === 0 ? "0412" : pad(Math.floor(r() * 9000) + 1000).slice(-4);
    const low: Record<string, number> = {};
    let count = 0;
    for (const s of subjects) {
      const n = r() < 0.45 ? Math.floor(r() * 3) + 1 : 0;
      if (n) low[s] = n;
      count += n;
    }
    if (count === 0) {
      low["수학"] = 1;
      count = 1;
    }
    const created = fmt(parse(NOW) - Math.floor(r() * 24 * DAY) - Math.floor(r() * 600) * MIN);
    /* 열에 셋은 채점을 마쳤고, 열에 둘은 하다 말았다 */
    const p = r();
    const done = i === 0 ? 0 : p < 0.3 ? count : p < 0.5 ? Math.max(1, Math.floor(count / 2)) : 0;
    const lastAt = done ? fmt(Math.min(parse(NOW), parse(created) + Math.floor(r() * 3 * DAY) + 40 * MIN)) : null;
    out.push({
      key: `g-${i}`,
      seat,
      name: nameOf(r),
      code: codeOf(r),
      grade: i === 0 ? "초4" : grades[Math.floor(r() * grades.length)],
      round: i === 0 ? rounds[0] : rounds[Math.min(2, Math.floor(r() * r() * 3))],
      low,
      count,
      min: i === 0 ? 0.48 : Math.round((0.3 + r() * 0.44) * 100) / 100,
      done,
      created: i === 0 ? "2026-10-11 15:42" : created,
      lastAt,
      /* 채점이 시작된 답안지에는 늘 채점자가 있고, 채점 전이면 열에 넷은 아직 배정 전이다 */
      grader: i === 0 ? "서민정" : done || r() < 0.6 ? graders[Math.floor(r() * graders.length)] : null,
    });
  }
  /* 채점 창의 예시 두 장 — 0412 다음에 0418이 이어서 열린다(채점 전 · 생성일시 차례) */
  Object.assign(out[0], { name: "김하늘", code: "K7PM4XQ2", low: { 국어: 1, 수학: 1, 과학: 1 }, count: 3 });
  Object.assign(out[1], {
    seat: "0418",
    name: "이서준",
    code: "R4HT8WNB",
    grade: "초4",
    round: rounds[0],
    low: { 수학: 2 },
    count: 2,
    min: 0.58,
    done: 0,
    lastAt: null,
    created: "2026-10-11 15:36",
    grader: "서민정",
  });
  return out.sort((a, b) => b.created.localeCompare(a.created));
}

export const gradingRows = gradeRows();

/* ───────────────────────── 리포트 승인 ───────────────────────── */

export type Plan = { days: number; time: string };
export type Ed = { k: "sent"; at: string; how: "자동" | "직접" } | { k: "plan"; at: string } | { k: "wait" };

export type ReportRow = {
  id: string;
  seat: string;
  grade: string;
  round: string;
  member: { k: "none" } | { k: "doing"; left: number } | { k: "done"; at: string };
  /** 리포트가 만들어진 때 — 답안지 제출(회원 채점이 없으면 AI 채점이 끝난 때) */
  created: string;
  /** 일정을 세기 시작하는 때 — 채점이 끝난 때. 회원 채점 중이면 없다 */
  graded: string | null;
  /** 관리자가 「정밀본 지금 발행」으로 먼저 낸 때 */
  early: string | null;
};

/** 일정대로면 나가는 때 */
const dueOf = (from: string, p: Plan) =>
  p.days === 0 ? parse(from) : parse(`${fmt(parse(from) + p.days * DAY).slice(0, 10)} ${p.time}`);

/** 일정과 오늘로 두 판의 상태를 센다 — 일정을 바꾸면 같은 줄이 다른 상태가 된다 */
export function editionsOf(row: ReportRow, plans: { summary: Plan; full: Plan }, now = NOW) {
  if (!row.graded) return { summary: { k: "wait" } as Ed, full: { k: "wait" } as Ed };
  const sDue = dueOf(row.graded, plans.summary);
  /* 정밀본은 요약본보다 먼저 나가지 않는다 */
  const fDue = Math.max(sDue, dueOf(row.graded, plans.full));
  const at = (ms: number): Ed => (ms <= parse(now) ? { k: "sent", at: fmt(ms), how: "자동" } : { k: "plan", at: fmt(ms) });
  const summary = at(sDue);
  const full: Ed =
    row.early && parse(row.early) < fDue ? { k: "sent", at: row.early, how: "직접" } : at(fDue);
  return { summary, full };
}

function reportRows(): ReportRow[] {
  const r = rng(474);
  const out: ReportRow[] = [];
  for (let i = 0; i < 148; i++) {
    const seat = i === 0 ? "0474" : i === 1 ? "0412" : pad(Math.floor(r() * 9000) + 1000).slice(-4);
    const created = fmt(parse(NOW) - Math.floor(r() * 26 * DAY) - Math.floor(r() * 600) * MIN);
    const q = r();
    const member: ReportRow["member"] =
      i === 1 ? { k: "doing", left: 3 } : i === 0 || q < 0.6 ? { k: "none" } : q < 0.85
        ? { k: "done", at: fmt(Math.min(parse(NOW) - 30 * MIN, parse(created) + Math.floor(r() * 2 * DAY) + 50 * MIN)) }
        : { k: "doing", left: Math.floor(r() * 4) + 1 };
    const graded = member.k === "none" ? created : member.k === "done" ? member.at : null;
    const early = i > 1 && graded && r() < 0.08 ? fmt(parse(graded) + Math.floor(r() * 2 * DAY) + 3 * 60 * MIN) : null;
    out.push({
      id: i === 0 ? "RP-2026-3-0474" : i === 1 ? "RP-2026-3-0412" : `RP-${i}`,
      seat,
      grade: i < 2 ? "초4" : grades[Math.floor(r() * grades.length)],
      round: i < 2 ? rounds[0] : rounds[Math.min(2, Math.floor(r() * r() * 3))],
      member,
      created: i === 0 ? "2026-10-07 14:20" : i === 1 ? "2026-10-11 15:42" : created,
      graded: i === 0 ? "2026-10-07 14:20" : graded,
      early: early && parse(early) <= parse(NOW) ? early : null,
    });
  }
  return out.sort((a, b) => b.created.localeCompare(a.created));
}

export const reportRowsAll = reportRows();
