"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { designLinks } from "@/lib/designScreens";
import { ROUTE_CUT, rubric, type RubricLevel } from "@/lib/expertStore";
import DataTable, { type Col, type Filter } from "@/components/admin2/DataTable";
import { FormRow, PageHead, Tab } from "@/components/admin2/ui";
import ConsoleFrame from "../ConsoleFrame";
import { graders, gradingRows, inPeriod, periodOptions, rounds, type GradeRow } from "./pilotRows";

/**
 * 회원 채점 다듬기 (실제 주소 /admin2/grading/members · /admin2/grading/members/[답안지]) — 디자인 9(2026-12-03).
 *
 * 바뀐 것(사용자 요청):
 *
 *   ① 채점은 꼭 하지 않아도 된다 — AI 확신도가 0.75 미만인 문항이 있는 답안지만 목록에 나온다.
 *      나머지는 AI 점수 그대로 리포트가 된다.
 *   ② 답안지에 들어가면 그 확신도 낮은 문항만 점수를 넣는다. 다른 문항은 AI 점수로 확정이다.
 *   ③ 「진단 채점」 화면을 없앴다. 그 화면에서 보던 것(AI 판정 · 확신도 · 근거 · 루브릭)은 채점 창의
 *      「근거 보기」가 여는 창으로 옮겼다. 그 창에서 판정을 고르고 채점하면 채점 창이 다음 문항으로 넘어간다.
 *
 * 값은 예시다 — 응시번호 0412(초4 · 2026 파일럿 3회차). 점수 단추는 이 화면 안에서만 눌리고 저장되지 않는다.
 */

const to = designLinks("grading-lowconf");
const roundName = "2026 파일럿 3회차";

/**
 * 최상위 관리자의 화면이다(2026-12-04 요청). 답안지가 100장을 넘는다고 보고, 목록에서 여러 장을 골라
 * 채점자를 한 번에 배정한다. 관리자도 답안지에 들어가 직접 채점할 수 있다. 메뉴에서 「진단 채점」을 뺀다.
 */
const hideMenu = ["/admin2/grading"];

export type Item = {
  subject: string;
  no: number;
  kind: string;
  max: number;
  stem: string;
  answer: string;
  ai: RubricLevel;
  confidence: number;
  why: string;
};

/** 0412 답안지에서 확신도가 0.75 미만으로 나온 문항 셋 — 나머지 38문항은 AI 점수로 확정 */
const items0412: Item[] = [
  {
    subject: "국어",
    no: 7,
    kind: "서술형",
    max: 2,
    stem: "글쓴이가 마지막 문단에서 ‘작은 습관’을 다시 말한 까닭을 글의 내용을 들어 쓰시오.",
    answer: "작은 습관이 모이면 큰 변화가 된다는 것을 강조하려고. 그래서 처음에도 말하고 끝에도 말했다.",
    ai: "partial",
    confidence: 0.62,
    why: "강조하려 했다는 답은 맞습니다. 다만 글에 나온 예(물 마시기 · 일기 쓰기)를 들지 않아 근거가 약합니다. ‘처음에도 말했다’를 근거로 볼지 판단이 갈립니다.",
  },
  {
    subject: "수학",
    no: 14,
    kind: "서술형",
    max: 2,
    stem: "사과 24개를 한 봉지에 4개씩 담고, 남은 봉지 수의 절반을 친구에게 주었습니다. 남은 봉지는 몇 개인지 풀이 과정과 함께 쓰시오.",
    answer: "24 ÷ 4 = 6\n6 ÷ 2 = 3\n답 3봉지",
    ai: "full",
    confidence: 0.71,
    why: "식과 답이 모두 맞습니다. 풀이를 말로 설명하지 않고 식만 적어, ‘풀이 과정’ 조건을 채웠는지 확신이 낮습니다.",
  },
  {
    subject: "과학",
    no: 18,
    kind: "서술형",
    max: 2,
    stem: "얼음을 넣은 컵 겉면에 물방울이 맺히는 까닭을 쓰시오.",
    answer: "컵이 차가워서 물이 밖으로 나온다.",
    ai: "none",
    confidence: 0.48,
    why: "‘물이 밖으로 나온다’는 컵 안의 물이 스며 나온다는 뜻으로 읽혀 오답으로 보았습니다. 공기 중 수증기가 차가워졌다는 뜻일 수도 있어 확신이 낮습니다.",
  },
];

/** 0418 답안지 — 수학 둘. 둘째 답은 서술형 최대 길이(200자)에 가깝다 — 채점 창 크기를 이 답에 맞췄다 */
const items0418: Item[] = [
  {
    subject: "수학",
    no: 9,
    kind: "서술형",
    max: 2,
    stem: "직사각형의 가로가 8cm, 세로가 5cm입니다. 이 직사각형과 둘레가 같은 정사각형의 한 변은 몇 cm인지 풀이 과정과 함께 쓰시오.",
    answer: "둘레 8+5+8+5=26\n26÷4=6.5\n답 6.5cm",
    ai: "full",
    confidence: 0.69,
    why: "답은 맞습니다. 둘레를 더하는 식은 있으나 왜 4로 나누는지 말이 없어 ‘풀이 과정’을 채웠는지 확신이 낮습니다.",
  },
  {
    subject: "수학",
    no: 17,
    kind: "서술형",
    max: 2,
    stem: "민수는 3일 동안 책을 읽었습니다. 첫날은 전체의 1/4, 둘째 날은 남은 쪽수의 1/3을 읽었고 셋째 날 60쪽을 읽어 다 읽었습니다. 책은 모두 몇 쪽인지 풀이 과정과 함께 쓰시오.",
    answer:
      "첫날 1/4을 읽으면 남은 것은 3/4이다. 둘째 날은 남은 것의 1/3이니까 3/4의 1/3은 1/4이다. 그러면 첫날과 둘째 날을 더하면 1/4+1/4=2/4=1/2이고 남은 것은 1/2이다. 셋째 날 60쪽을 읽어서 다 읽었으니까 1/2이 60쪽이다. 그래서 전체는 60×2=120쪽이다. 답 120쪽",
    ai: "full",
    confidence: 0.58,
    why: "풀이와 답이 맞습니다. 다만 ‘3/4의 1/3은 1/4’을 계산 없이 적어, 이 부분을 이해했는지 근거가 약하다고 보았습니다.",
  },
];

export type Sheet = { key: string; seat: string; name: string; code: string; grade: string; items: Item[]; preset: number[] };

/**
 * 채점 창이 이어서 넘기는 답안지 — 목록의 「채점 전」 차례대로(2026-12-04 요청). 한 장을 마치면 다음 장의 첫
 * 문항이 바로 열린다. 예시는 두 장이다.
 */
export const sheets: Sheet[] = [
  { key: "2026-3-0412", seat: "0412", name: "김하늘", code: "K7PM4XQ2", grade: "초4", items: items0412, preset: [1, 2, 1] },
  { key: "2026-3-0418", seat: "0418", name: "이서준", code: "R4HT8WNB", grade: "초4", items: items0418, preset: [2, 1] },
];
const here = to(sheets[0].key);
/** 이어서 채점할 답안지 수 — 채점 전 · 채점 중 */
const queueTotal = gradingRows.filter((r) => r.done < r.count).length;

const levels: RubricLevel[] = ["full", "partial", "none"];
const pointOf = (level: RubricLevel) => rubric[level].point;
const toneOf = (level: RubricLevel) =>
  level === "full" ? "var(--a2-ok)" : level === "partial" ? "var(--a2-warn)" : "var(--a2-danger)";
const levelOfPoint = (p: number): RubricLevel => (p >= 2 ? "full" : p === 1 ? "partial" : "none");

/** 주소 → 몇째 답안지의 몇째 문항, 근거 창이 열렸는가 */
type Scene = { si: number; open: number; why: boolean };
function sceneOf(state: string): Scene | null {
  for (const [si, sh] of sheets.entries()) {
    if (!state.startsWith(`${sh.key}/`)) continue;
    const tail = state.slice(sh.key.length + 1);
    const m = /^grade\/(\d+)$/.exec(tail);
    return { si, open: m ? +m[1] - 1 : 0, why: tail === "grade/why" };
  }
  return null;
}

export default function GradingLowConf({ state }: { state: string }) {
  const scene = sceneOf(state);
  return (
    <ConsoleFrame at="/admin2/grading/members" hide={hideMenu}>
      {scene === null ? <List slug={state} /> : <Bench key={state} scene={scene} />}
    </ConsoleFrame>
  );
}

/* ───────────────────────── 목록 ───────────────────────── */

type TabId = "todo" | "doing" | "done" | "all";

const lowText = (r: GradeRow) =>
  Object.entries(r.low)
    .map(([s, n]) => `${s} ${n}`)
    .join(" · ");

/** 날짜 칸 — 날짜와 시각을 두 줄로 */
function When({ at }: { at: string | null }) {
  if (!at) return <span className="text-(--a2-ink-4)">—</span>;
  return (
    <span className="inline-flex flex-col">
      <span className="a2-mono a2-t-sm text-(--a2-ink-2)">{at.slice(0, 10)}</span>
      <span className="a2-mono a2-t-xs text-(--a2-ink-4)">{at.slice(11)}</span>
    </span>
  );
}

const gradeCols: Col<GradeRow>[] = [
  {
    key: "seat",
    head: "응시번호",
    width: "7rem",
    nowrap: true,
    value: (r) => `${r.seat} ${r.grade}`,
    cell: (r) => (
      <span className="inline-flex items-center gap-1.5">
        {/* 줄을 누르면 이 링크가 눌린다 — 그 답안지의 채점 창이 바로 열린다 */}
        <Link href={`${here}/grade`} className="a2-mono font-semibold text-(--a2-ink)">
          {r.seat}
        </Link>
        <span className="a2-t-xs text-(--a2-ink-4)">{r.grade}</span>
      </span>
    ),
  },
  {
    key: "name",
    head: "학생",
    width: "5.5rem",
    nowrap: true,
    value: (r) => r.name,
    cell: (r) => <span className="a2-t-sm font-semibold text-(--a2-ink)">{r.name}</span>,
  },
  {
    key: "code",
    head: "코드",
    width: "6.5rem",
    nowrap: true,
    value: (r) => r.code,
    cell: (r) => <span className="a2-mono a2-t-sm text-(--a2-ink-2)">{r.code}</span>,
  },
  {
    key: "round",
    head: "진단명",
    width: "100%",
    value: (r) => r.round,
    cell: (r) => <span className="a2-t-sm text-(--a2-ink)">{r.round}</span>,
  },
  {
    key: "low",
    head: "확인할 문항",
    width: "10rem",
    nowrap: true,
    value: (r) => `${r.count}문항 ${lowText(r)}`,
    sort: (r) => r.count,
    cell: (r) => (
      <span className="inline-flex flex-col">
        <span className="a2-num a2-t-sm font-semibold text-(--a2-ink)">{r.count}문항</span>
        <span className="a2-t-xs text-(--a2-ink-4)">{lowText(r)}</span>
      </span>
    ),
  },
  {
    key: "min",
    head: "최저 확신도",
    width: "6.5rem",
    nowrap: true,
    value: (r) => r.min.toFixed(2),
    sort: (r) => r.min,
    cell: (r) => (
      <span className="a2-mono a2-t-sm font-semibold" style={{ color: "var(--a2-danger)" }}>
        {r.min.toFixed(2)}
      </span>
    ),
  },
  {
    key: "progress",
    head: "채점",
    width: "6.5rem",
    nowrap: true,
    value: (r) => `${r.done}/${r.count}`,
    sort: (r) => r.done / r.count,
    cell: (r) => (
      <span className="inline-flex flex-col">
        <span className="a2-num a2-t-sm text-(--a2-ink)">
          {r.done} / {r.count}
        </span>
        {r.done < r.count ? (
          <span className="a2-t-xs font-semibold" style={{ color: "var(--a2-warn)" }}>
            {r.count - r.done}문항 남음
          </span>
        ) : (
          <span className="a2-t-xs font-semibold" style={{ color: "var(--a2-ok)" }}>
            완료
          </span>
        )}
      </span>
    ),
  },
  {
    key: "grader",
    head: "채점자",
    width: "6rem",
    nowrap: true,
    value: (r) => r.grader ?? "미배정",
    cell: (r) =>
      r.grader ? (
        <span className="a2-t-sm text-(--a2-ink-2)">{r.grader}</span>
      ) : (
        <span className="a2-t-xs font-semibold" style={{ color: "var(--a2-warn)" }}>
          미배정
        </span>
      ),
  },
  {
    key: "created",
    head: "생성일시",
    width: "7.5rem",
    nowrap: true,
    value: (r) => r.created,
    cell: (r) => <When at={r.created} />,
  },
  {
    key: "lastAt",
    head: "마지막 채점",
    width: "7.5rem",
    nowrap: true,
    hide: "lg",
    value: (r) => r.lastAt ?? "",
    cell: (r) => <When at={r.lastAt} />,
  },
];

const gradeFilters: Filter<GradeRow>[] = [
  {
    id: "round",
    label: "진단명",
    options: rounds.map((v) => ({ value: v, label: v })),
    match: (r, x) => r.round === x,
  },
  {
    id: "grade",
    label: "학년",
    options: [...new Set(gradingRows.map((r) => r.grade))].sort().map((v) => ({ value: v, label: v })),
    match: (r, x) => r.grade === x,
  },
  {
    id: "subject",
    label: "과목",
    options: ["국어", "수학", "과학"].map((v) => ({ value: v, label: v })),
    match: (r, x) => !!r.low[x],
  },
  {
    id: "grader",
    label: "채점자",
    options: [...graders, "미배정"].map((v) => ({ value: v, label: v })),
    match: (r, x) => (r.grader ?? "미배정") === x,
  },
  {
    id: "conf",
    label: "확신도",
    options: [
      { value: "0.5", label: "0.50 미만" },
      { value: "0.65", label: "0.65 미만" },
    ],
    match: (r, x) => r.min < +x,
  },
  {
    id: "created",
    label: "생성일",
    options: periodOptions,
    match: (r, x) => inPeriod(r.created, x),
  },
];

/** 배정 창 예시 — 채점 전이면서 채점자가 없는 답안지 앞 12장을 골라 둔 모습 */
const unassigned = gradingRows.filter((r) => r.done === 0 && !r.grader);
const preset = unassigned.slice(0, 12).map((r) => r.key);
const ASSIGNEE = "김도윤";

export function List({ slug }: { slug: string }) {
  const router = useRouter();
  const empty = slug === "empty";
  const assigned = slug === "assign/done";
  const [tab, setTab] = useState<TabId>("todo");
  const [chosen, setChosen] = useState<string[]>(slug === "assign" ? preset : []);

  /* 배정한 뒤 — 고른 12장에 채점자가 붙었다 */
  const base = assigned ? gradingRows.map((r) => (preset.includes(r.key) ? { ...r, grader: ASSIGNEE } : r)) : gradingRows;
  const all = empty ? base.filter((r) => r.done === r.count) : base;
  const tabs: { id: TabId; label: string; rows: GradeRow[] }[] = [
    { id: "todo", label: "채점 전", rows: all.filter((r) => r.done === 0) },
    { id: "doing", label: "채점 중", rows: all.filter((r) => r.done > 0 && r.done < r.count) },
    { id: "done", label: "채점 완료", rows: all.filter((r) => r.done === r.count) },
    { id: "all", label: "전체", rows: all },
  ];
  const current = tabs.find((t) => t.id === tab)!;

  return (
    <>
      <PageHead
        title="회원 채점"
        tabs={tabs.map((t) => (
          <Tab
            key={t.id}
            label={t.label}
            count={t.rows.length}
            active={tab === t.id}
            onClick={() => {
              setTab(t.id);
              setChosen([]);
            }}
          />
        ))}
      />

      {assigned && (
        <div className="border-b border-(--a2-line) px-4 py-2.5 a2-t-sm font-semibold" style={{ color: "var(--a2-ok)" }}>
          답안지 {preset.length}장을 {ASSIGNEE} 채점자에게 배정했습니다. 채점자에게 알림이 갔습니다.
        </div>
      )}

      <DataTable
        key={tab}
        rows={current.rows}
        cols={gradeCols}
        filters={gradeFilters}
        getKey={(r) => r.key}
        rowLink
        pageSize={25}
        searchHint="응시번호 · 학생 · 코드 · 채점자"
        showCount={false}
        csv={{ name: "회원 채점" }}
        selection={
          tab === "done"
            ? undefined
            : {
                chosen,
                onToggle: (k) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k])),
                onToggleMany: (keys, on) =>
                  setChosen((c) => (on ? [...new Set([...c, ...keys])] : c.filter((x) => !keys.includes(x)))),
                labelOf: (r) => `응시번호 ${r.seat}`,
                blockedOf: (r) => (r.done === r.count ? "채점이 끝난 답안지입니다" : null),
              }
        }
        toolbarExtra={
          tab === "done" ? undefined : (
            <button
              type="button"
              className="a2-btn a2-btn-sm a2-btn-primary"
              disabled={chosen.length === 0}
              onClick={() => router.push(to("assign"))}
            >
              채점자 배정{chosen.length > 0 ? ` (${chosen.length})` : ""}
            </button>
          )
        }
        empty={`확신도 ${ROUTE_CUT} 미만인 문항이 있는 답안지가 없습니다. 모두 AI 점수로 리포트가 만들어집니다.`}
      />

      {slug === "assign" && (
        <AssignDialog
          count={chosen.length}
          left={gradingRows.filter((r) => chosen.includes(r.key)).reduce((n, r) => n + r.count - r.done, 0)}
          onClose={() => router.push(to())}
          onSave={() => router.push(to("assign/done"))}
        />
      )}
    </>
  );
}

/** 채점자마다 지금 들고 있는 답안지 — 고를 때 일이 한 사람에게 몰리지 않게 */
const loadOf = (name: string) => gradingRows.filter((r) => r.grader === name && r.done < r.count).length;

function AssignDialog({
  count,
  left,
  onClose,
  onSave,
}: {
  count: number;
  left: number;
  onClose: () => void;
  onSave: () => void;
}) {
  const [who, setWho] = useState(ASSIGNEE);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="채점자 배정"
        className="a2-panel flex w-full max-w-xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="a2-panel-head">
          <h2 className="a2-h">채점자 배정</h2>
          <button type="button" className="a2-btn a2-btn-sm" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="a2-form">
          <FormRow label="고른 답안지">
            <span className="a2-num a2-t-sm font-semibold text-(--a2-ink)">{count}장</span>
            <span className="a2-t-xs text-(--a2-ink-4)">확인할 문항 {left}개</span>
          </FormRow>
          <FormRow label="채점자" req>
            <span className="grid w-full gap-1.5">
              {graders.map((g) => (
                <label key={g} className="a2-choice items-center">
                  <input type="radio" name="assignee" checked={who === g} onChange={() => setWho(g)} />
                  <span className="flex w-full items-baseline justify-between gap-3">
                    <span className="font-semibold text-(--a2-ink)">{g}</span>
                    <span className="a2-t-xs text-(--a2-ink-4)">지금 맡은 답안지 {loadOf(g)}장</span>
                  </span>
                </label>
              ))}
            </span>
          </FormRow>
        </div>
        <p className="border-t border-(--a2-line) px-4 py-2.5 a2-t-xs text-(--a2-ink-3)">
          이미 다른 채점자가 있는 답안지는 새 채점자로 바뀝니다. 그 사람이 넣어 둔 점수는 그대로 남습니다.
        </p>
        <div className="flex justify-end gap-1.5 border-t border-(--a2-line) px-4 py-3">
          <button type="button" className="a2-btn" onClick={onClose}>
            취소
          </button>
          <button type="button" className="a2-btn a2-btn-primary" onClick={onSave}>
            배정
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── 목록 위의 채점 창 ───────────────────────── */

/*
 * 목록에서 줄을 누르면 답안지 화면을 거치지 않고 바로 채점 창이 열린다(2026-12-04 요청).
 * 답안지 화면에 있던 것(진단명 · 생성일시 · 채점자 · 나머지 문항은 AI 점수로 확정)은 창 머리로 옮겼다.
 * 창을 닫으면 목록 그대로이고, 마지막 문항까지 채점하면 목록 위에 「채점을 마쳤습니다」가 뜬다.
 */
const gradePath = (sh: Sheet, i: number) => (i === 0 ? `${to(sh.key)}/grade` : `${to(sh.key)}/grade/${i + 1}`);

function Bench({ scene }: { scene: Scene }) {
  const router = useRouter();
  const sheet = sheets[scene.si];
  const next = sheets[scene.si + 1];
  const open = Math.min(scene.open, sheet.items.length - 1);
  /* 점수 단추가 눌리는 모습을 보이려고 이 화면 안에서만 들고 있다 — 저장하지 않는다. 앞 문항은 매겨 둔 모습 */
  const [scores, setScores] = useState<(number | null)[]>(sheet.items.map((_, k) => (k < open ? sheet.preset[k] : null)));
  const setScore = (i: number, p: number | null) => setScores((cur) => cur.map((v, k) => (k === i ? p : v)));
  /* 다음 문항으로 — 이 답안지의 마지막이면 다음 답안지의 첫 문항으로. 예시가 다하면 목록으로 */
  const advance = (i: number) =>
    router.push(i + 1 < sheet.items.length ? gradePath(sheet, i + 1) : next ? gradePath(next, 0) : to());

  return (
    <>
      <List slug="" />
      <GradeDialog
        sheet={sheet}
        at={scene.si + 1}
        i={open}
        score={scores[open]}
        onScore={(p) => setScore(open, p)}
        onNext={() => advance(open)}
        onPrev={() => router.push(open > 0 ? gradePath(sheet, open - 1) : gradePath(sheets[scene.si - 1], sheets[scene.si - 1].items.length - 1))}
        canPrev={open > 0 || scene.si > 0}
        onPick={(i) => router.push(gradePath(sheet, i))}
        onClose={() => router.push(to())}
        whyOpen={scene.why}
        whyHasUrl={scene.si === 0 && open === 0}
        onWhy={() => router.push(`${to(sheet.key)}/grade/why`)}
        onWhyClose={() => router.push(gradePath(sheet, open))}
        scores={scores}
      />
    </>
  );
}

/* ───────────────────────── 채점 창 ───────────────────────── */

export function GradeDialog({
  sheet,
  high,
  at,
  canPrev,
  whyHasUrl,
  i,
  score,
  scores,
  onScore,
  onNext,
  onPrev,
  onPick,
  onClose,
  whyOpen,
  onWhy,
  onWhyClose,
}: {
  sheet: Sheet;
  /**
   * 확신도 0.75 이상 문항도 보기(디자인 10 · 2026-12-05 요청) — 주면 문항 줄 오른쪽에 체크가 선다.
   * 켜면 sheet.items에 AI 점수로 확정된 문항이 함께 들어온다. 디자인 9에서는 주지 않는다.
   */
  high?: { on: boolean; count: number; onToggle: () => void };
  /** 이어서 채점하는 답안지 가운데 몇째인가 */
  at: number;
  canPrev: boolean;
  /** 근거 창을 주소로 여는 문항인가(디자인 목록에 그 상태가 있다) */
  whyHasUrl: boolean;
  i: number;
  score: number | null;
  scores: (number | null)[];
  onScore: (p: number | null) => void;
  onNext: () => void;
  onPrev: () => void;
  onPick: (i: number) => void;
  onClose: () => void;
  whyOpen: boolean;
  onWhy: () => void;
  onWhyClose: () => void;
}) {
  const items = sheet.items;
  const it = items[i];
  const last = i === items.length - 1;
  const [why, setWhy] = useState(whyOpen);
  /** AI 점수로 확정된 문항(확신도 0.75 이상) — 보기를 켰을 때만 들어온다 */
  const sure = it.confidence >= ROUTE_CUT;
  const firstSure = items.findIndex((x) => x.confidence >= ROUTE_CUT);

  /*
   * 숫자 키로 점수 고르기(2026-12-04 요청) — 1은 0점, 2는 1점, 3은 2점 … 만점까지.
   * 근거 보기 창이 열려 있거나 글을 쓰는 칸에 있을 때는 듣지 않는다.
   */
  const pick = useRef(onScore);
  useEffect(() => {
    pick.current = onScore;
  });
  useEffect(() => {
    if (why) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > it.max + 1) return;
      e.preventDefault();
      pick.current(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [why, it.max]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
      <div role="dialog" aria-modal="true" aria-label="채점하기" className="a2-panel flex h-[44rem] max-h-[94vh] w-[60rem] max-w-full flex-col">
        {/*
          크기를 정해 둔다(2026-12-04 요청) — 답이 짧든 길든(서술형 최대 200자) 창이 같은 자리 · 같은 크기라
          점수 단추가 문항마다 움직이지 않는다. 넘치는 발문만 가운데 칸 안에서 굴린다.
          머리 — 누구의 답안지인가, 몇째 답안지 · 몇째 문항인가 */}
        <div className="a2-panel-head">
          <div className="flex min-w-0 items-baseline gap-2">
            <h2 className="a2-h">채점하기</h2>
            <span className="a2-t-xs text-(--a2-ink-4)">
              <span className="a2-mono">{sheet.seat}</span> · {sheet.name} · <span className="a2-mono">{sheet.code}</span> · {sheet.grade} · {roundName}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="a2-t-xs text-(--a2-ink-3)">
              답안지 <b className="a2-num text-(--a2-ink)">{at}</b> / {queueTotal} · 문항 <b className="a2-num text-(--a2-ink)">{i + 1}</b> / {items.length}
            </span>
            <button type="button" className="a2-btn a2-btn-sm" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>
        <div className="flex items-start gap-3 border-b border-(--a2-line) px-3 py-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {items.map((x, k) => {
              const xs = x.confidence >= ROUTE_CUT;
              /* AI 확정 문항은 점수를 바꿨을 때만 표시가 붙는다 */
              const mark = xs ? (scores[k] !== null && scores[k] !== pointOf(x.ai) ? " ✎" : "") : scores[k] !== null && k !== i ? " ✓" : "";
              return (
                <span key={`${x.subject}-${x.no}`} className="contents">
                  {k === firstSure && (
                    <span className="ml-1.5 border-l border-(--a2-line) pl-2.5 a2-t-xs font-semibold text-(--a2-ink-4)">AI 확정</span>
                  )}
                  <button
                    type="button"
                    aria-current={k === i ? "step" : undefined}
                    onClick={() => onPick(k)}
                    className={`a2-btn a2-btn-sm ${k === i ? "a2-btn-primary" : ""}`}
                    style={xs && k !== i ? { color: "var(--a2-ink-3)", borderStyle: "dashed" } : undefined}
                  >
                    {x.subject} {x.no}번{mark}
                  </button>
                </span>
              );
            })}
          </div>
          {high && (
            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 pt-1 a2-t-xs font-semibold text-(--a2-ink-2)">
              <input type="checkbox" checked={high.on} onChange={high.onToggle} />
              확신도 {ROUTE_CUT} 이상 문항도 보기
              <span className="a2-num font-normal text-(--a2-ink-4)">({high.count})</span>
            </label>
          )}
        </div>

        <div className="grid flex-1 content-start gap-4 overflow-y-auto p-4">
          <div>
            <p className="a2-t-xs font-semibold text-(--a2-ink-4)">
              {it.subject} {it.no}번 · {it.kind} · {it.max}점
            </p>
            <p className="mt-1 a2-t-md font-semibold text-(--a2-ink)">{it.stem}</p>
          </div>
          {/* 아이가 쓴 그대로 — 맞춤법을 고쳐 보여 주면 채점하는 눈이 달라진다 */}
          <div className="min-h-[10.5rem] rounded border border-(--a2-line) bg-(--a2-bg) px-3 py-3">
            <p className="a2-t-xs font-semibold text-(--a2-ink-4)">학생 답</p>
            <p className="mt-1 whitespace-pre-wrap a2-t-md text-(--a2-ink)">{it.answer}</p>
          </div>
        </div>

        {/* 점수 칸 — AI 점수와 확신도, 근거 보기 */}
        <div className="grid gap-3 border-t border-(--a2-line) px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="a2-t-sm text-(--a2-ink-3)">
              AI 점수 <b className="a2-num text-(--a2-ink)">{pointOf(it.ai)}점</b>
            </span>
            <span className="a2-mono a2-t-sm font-semibold" style={{ color: sure ? "var(--a2-ok)" : "var(--a2-danger)" }}>
              확신도 {it.confidence.toFixed(2)}
            </span>
            <button type="button" className="a2-btn a2-btn-sm" onClick={() => (whyHasUrl && !whyOpen ? onWhy() : setWhy(true))}>
              근거 보기
            </button>
            {sure &&
              (score === null || score === pointOf(it.ai) ? (
                <span className="a2-t-xs text-(--a2-ink-3)">AI 점수로 확정된 문항입니다. 고칠 때만 점수를 누르세요.</span>
              ) : (
                <span className="a2-t-xs font-semibold" style={{ color: "var(--a2-warn)" }}>
                  AI {pointOf(it.ai)}점 → {score}점으로 고칩니다. 리포트에 고친 점수가 들어갑니다.
                </span>
              ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 a2-t-sm font-semibold text-(--a2-ink)">점수</span>
            {Array.from({ length: it.max + 1 }, (_, p) => (
              <button
                key={p}
                type="button"
                aria-pressed={score === p}
                onClick={() => onScore(score === p ? null : p)}
                aria-keyshortcuts={String(p + 1)}
                className={`a2-btn gap-1.5 ${score === p ? "a2-btn-primary" : ""}`}
              >
                {p}점
                <kbd className="a2-kbd">{p + 1}</kbd>
              </button>
            ))}
            <span className="a2-t-xs text-(--a2-ink-4)">
              숫자 키 {Array.from({ length: it.max + 1 }, (_, p) => p + 1).join(" · ")}을 누르면 점수가 골라집니다
            </span>
            <span className="ml-auto flex gap-1.5">
              <button type="button" className="a2-btn" disabled={!canPrev} onClick={onPrev}>
                ← 이전
              </button>
              <button type="button" className="a2-btn a2-btn-primary" disabled={score === null} onClick={onNext}>
                {last ? "다음 답안지 →" : "다음 문항 →"}
              </button>
            </span>
          </div>
        </div>
      </div>

      {why && (
        <WhyDialog
          item={it}
          last={last}
          onClose={() => {
            setWhy(false);
            /* 주소로 연 근거 창(…/grade/why)이면 주소도 채점 창으로 되돌린다 */
            if (whyOpen) onWhyClose();
          }}
          onScore={(level) => {
            onScore(pointOf(level));
            onNext();
          }}
          current={score === null ? null : levelOfPoint(score)}
        />
      )}
    </div>
  );
}

/* ───────────────────────── 근거 보기 창 — 예전 「진단 채점」 화면이 여기로 ───────────────────────── */

function WhyDialog({
  item,
  last,
  current,
  onClose,
  onScore,
}: {
  item: Item;
  last: boolean;
  current: RubricLevel | null;
  onClose: () => void;
  onScore: (level: RubricLevel) => void;
}) {
  const [level, setLevel] = useState<RubricLevel | null>(current);
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="근거 보기"
        className="a2-panel flex max-h-[90vh] w-full max-w-3xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="a2-panel-head">
          <div className="flex min-w-0 items-baseline gap-2">
            <h2 className="a2-h">근거 보기</h2>
            <span className="a2-t-xs text-(--a2-ink-4)">
              {item.subject} {item.no}번 · {item.kind}
            </span>
          </div>
          <button type="button" className="a2-btn a2-btn-sm" onClick={onClose}>
            닫기
          </button>
        </div>

        <div className="overflow-y-auto">
          <div className="a2-form">
            <FormRow label="AI 판정">
              <span className="a2-t-sm font-semibold" style={{ color: toneOf(item.ai) }}>
                {rubric[item.ai].label} · {pointOf(item.ai)}점
              </span>
              {item.confidence >= ROUTE_CUT ? (
                <>
                  <span className="a2-mono a2-t-sm font-semibold" style={{ color: "var(--a2-ok)" }}>
                    확신도 {item.confidence.toFixed(2)}
                  </span>
                  <span className="a2-t-xs text-(--a2-ink-3)">{ROUTE_CUT} 이상이라 AI 점수로 확정되었습니다</span>
                </>
              ) : (
                <>
                  <span className="a2-mono a2-t-sm font-semibold" style={{ color: "var(--a2-danger)" }}>
                    확신도 {item.confidence.toFixed(2)}
                  </span>
                  <span className="a2-t-xs" style={{ color: "var(--a2-danger)" }}>
                    {ROUTE_CUT} 미만이라 사람이 확인합니다
                  </span>
                </>
              )}
            </FormRow>
            <FormRow label="근거">
              <span className="a2-t-sm text-(--a2-ink-2)">{item.why}</span>
            </FormRow>
            <FormRow label="루브릭" req>
              <span className="grid w-full gap-1.5">
                {levels.map((v) => (
                  <label key={v} className="a2-choice items-start">
                    <input type="radio" name="why-level" checked={level === v} onChange={() => setLevel(v)} />
                    <span className="grid gap-0.5">
                      <span className="font-semibold" style={{ color: toneOf(v) }}>
                        {rubric[v].label} · {rubric[v].point}점
                      </span>
                      <span className="a2-t-xs text-(--a2-ink-3)">{rubric[v].guide}</span>
                    </span>
                  </label>
                ))}
              </span>
            </FormRow>
            <FormRow label="메모">
              <textarea
                className="a2-textarea"
                rows={2}
                placeholder="AI와 다르게 본 까닭을 적어 두면 다음 회차에 고칠 곳이 남습니다."
              />
            </FormRow>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 border-t border-(--a2-line) px-4 py-3">
          {!level && <span className="mr-auto a2-t-xs text-(--a2-ink-4)">루브릭에서 하나를 고르세요.</span>}
          <button type="button" className="a2-btn" onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className="a2-btn a2-btn-primary"
            disabled={!level}
            onClick={() => level && onScore(level)}
          >
            {last ? "채점하고 다음 답안지 →" : "채점하고 다음 문항 →"}
          </button>
        </div>
      </div>
    </div>
  );
}
