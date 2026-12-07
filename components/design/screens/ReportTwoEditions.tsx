"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { designLinks } from "@/lib/designScreens";
import DataTable, { type Col, type Filter } from "@/components/admin2/DataTable";
import { Body, FormRow, PageHead, Panel, Tab } from "@/components/admin2/ui";
import ConsoleFrame from "../ConsoleFrame";
import { NOW, editionsOf, inPeriod, periodOptions, reportRowsAll, rounds, type ReportRow } from "./pilotRows";

/**
 * 리포트 발행 · 요약본과 정밀본을 따로 (실제 주소 /admin2/reports/approval · /admin2/reports/approval/[리포트])
 * — 디자인 9(2026-12-03, 파일럿 리포트 관리).
 *
 *   ① 회원 채점이 없는 답안지(확신도 0.75 미만 문항이 없음)는 AI 채점이 끝나는 대로 요약본이 나간다.
 *      회원 채점이 있는 답안지는 그 채점을 마친 때부터 센다.
 *   ② 정밀본은 스케줄러에 맞춰 나가고, 관리자가 「정밀본 지금 발행」으로 먼저 낼 수 있다.
 *      요약본도 일정을 1일 뒤 이상으로 잡았으면 「요약본 지금 발행」으로 먼저 낼 수 있다(2026-12-04 요청).
 *   ③ 발행 일정은 요약본 · 정밀본을 따로 정한다 — 「채점이 끝나는 대로」 · 1일 · 3일 · 7일 뒤 · 시각.
 *
 * 값은 예시다 — 오늘은 2026-10-12 10:00, 2026 파일럿 3회차.
 */

const to = designLinks("report-editions");
const AT = "/admin2/reports/approval";
const ID = "RP-2026-3-0474";
const ID_WAIT = "RP-2026-3-0412";
/** 요약본이 아직 예정인 리포트 — 일정을 요약본 1일 · 정밀본 3일로 바꾼 뒤의 상세 */
const ID_SUM = "RP-2026-3-0493";

type Plan = { days: number; time: string };
const before = { summary: { days: 0, time: "09:00" }, full: { days: 7, time: "09:00" } };
const after = { summary: { days: 1, time: "09:00" }, full: { days: 3, time: "09:00" } };

const planText = (p: Plan) => (p.days === 0 ? "채점이 끝나는 대로" : `채점 완료 ${p.days}일 뒤 ${p.time === "09:00" ? "오전 9시" : p.time}`);

/** 한 판의 발행 상태 */
type Ed =
  | { k: "sent"; at: string; how: "자동" | "직접" }
  | { k: "plan"; at: string }
  | { k: "wait" };

type Row = {
  id: string;
  seat: string;
  grade: string;
  member: { k: "none" } | { k: "doing"; left: number } | { k: "done"; at: string };
  graded: string | null;
  summary: Ed;
  full: Ed;
};

const rowsBefore: Row[] = [
  {
    id: ID,
    seat: "0474",
    grade: "초4",
    member: { k: "none" },
    graded: "2026-10-07 14:20",
    summary: { k: "sent", at: "2026-10-07 14:20", how: "자동" },
    full: { k: "plan", at: "2026-10-14 09:00" },
  },
  {
    id: "RP-2026-3-0481",
    seat: "0481",
    grade: "초5",
    member: { k: "none" },
    graded: "2026-10-10 11:02",
    summary: { k: "sent", at: "2026-10-10 11:02", how: "자동" },
    full: { k: "plan", at: "2026-10-17 09:00" },
  },
  {
    id: "RP-2026-3-0418",
    seat: "0418",
    grade: "초4",
    member: { k: "done", at: "2026-10-11 16:05" },
    graded: "2026-10-11 16:05",
    summary: { k: "sent", at: "2026-10-11 16:05", how: "자동" },
    full: { k: "plan", at: "2026-10-18 09:00" },
  },
  {
    id: ID_WAIT,
    seat: "0412",
    grade: "초4",
    member: { k: "doing", left: 3 },
    graded: null,
    summary: { k: "wait" },
    full: { k: "wait" },
  },
  {
    id: ID_SUM,
    seat: "0493",
    grade: "초6",
    member: { k: "none" },
    graded: "2026-10-12 08:40",
    summary: { k: "plan", at: "2026-10-13 09:00" },
    full: { k: "plan", at: "2026-10-15 09:00" },
  },
];


/* ───────────────────────── 화면 ───────────────────────── */

export default function ReportTwoEditions({ state }: { state: string }) {
  const list = ["", "schedule", "schedule/saved", "done"].includes(state);
  return (
    <ConsoleFrame at={AT}>
      {list ? <List slug={state} /> : <Detail slug={state} />}
    </ConsoleFrame>
  );
}

/* ───────────────────────── 조각 ───────────────────────── */

function EdCell({ ed, waitText }: { ed: Ed; waitText: string }) {
  if (ed.k === "sent")
    return (
      <span className="inline-flex flex-col">
        <span className="a2-t-sm font-semibold" style={{ color: "var(--a2-ok)" }}>
          발행됨
        </span>
        <span className="a2-mono a2-t-xs text-(--a2-ink-4)">
          {ed.at} · {ed.how}
        </span>
      </span>
    );
  if (ed.k === "plan")
    return (
      <span className="inline-flex flex-col">
        <span className="a2-t-sm font-semibold" style={{ color: "var(--a2-warn)" }}>
          발행 예정
        </span>
        <span className="a2-mono a2-t-xs text-(--a2-ink-4)">{ed.at}</span>
      </span>
    );
  return <span className="a2-t-xs text-(--a2-ink-4)">{waitText}</span>;
}

function MemberCell({ m }: { m: Row["member"] }) {
  if (m.k === "none") return <span className="a2-t-sm text-(--a2-ink-3)">없음</span>;
  if (m.k === "doing")
    return (
      <span className="inline-flex flex-col">
        <span className="a2-t-sm font-semibold" style={{ color: "var(--a2-warn)" }}>
          채점 중
        </span>
        <span className="a2-t-xs text-(--a2-ink-4)">{m.left}문항 남음</span>
      </span>
    );
  return (
    <span className="inline-flex flex-col">
      <span className="a2-t-sm text-(--a2-ink)">채점 완료</span>
      <span className="a2-mono a2-t-xs text-(--a2-ink-4)">{m.at}</span>
    </span>
  );
}

/* ───────────────────────── 목록 ───────────────────────── */

type ListTab = "wait" | "member" | "done" | "all";

/** 목록의 한 줄 — 일정과 오늘로 센 두 판의 상태를 붙인 것 */
type LRow = ReportRow & { summary: Ed; full: Ed };

function When({ at }: { at: string | null }) {
  if (!at) return <span className="text-(--a2-ink-4)">—</span>;
  return (
    <span className="inline-flex flex-col">
      <span className="a2-mono a2-t-sm text-(--a2-ink-2)">{at.slice(0, 10)}</span>
      <span className="a2-mono a2-t-xs text-(--a2-ink-4)">{at.slice(11)}</span>
    </span>
  );
}

const edText = (e: Ed) => (e.k === "sent" ? `발행됨 ${e.at} ${e.how}` : e.k === "plan" ? `발행 예정 ${e.at}` : "대기");
const edSort = (e: Ed) => (e.k === "wait" ? "9" : e.k === "plan" ? `1${e.at}` : `0${e.at}`);
const memberText = (m: ReportRow["member"]) => (m.k === "none" ? "없음" : m.k === "doing" ? "채점 중" : "채점 완료");

const listCols: Col<LRow>[] = [
  {
    key: "seat",
    head: "응시번호",
    width: "7rem",
    nowrap: true,
    value: (r) => `${r.seat} ${r.grade}`,
    cell: (r) => (
      <span className="inline-flex items-center gap-1.5">
        <Link
          href={r.member.k === "doing" ? to(ID_WAIT) : r.summary.k === "plan" ? to(ID_SUM) : to(ID)}
          className="a2-mono font-semibold text-(--a2-ink)"
        >
          {r.seat}
        </Link>
        <span className="a2-t-xs text-(--a2-ink-4)">{r.grade}</span>
      </span>
    ),
  },
  {
    key: "round",
    head: "진단명",
    width: "100%",
    value: (r) => r.round,
    cell: (r) => <span className="a2-t-sm text-(--a2-ink)">{r.round}</span>,
  },
  {
    key: "member",
    head: "회원 채점",
    width: "6.5rem",
    nowrap: true,
    value: (r) => memberText(r.member),
    cell: (r) => <MemberCell m={r.member} />,
  },
  {
    key: "summary",
    head: "요약본",
    width: "9.5rem",
    nowrap: true,
    value: (r) => edText(r.summary),
    sort: (r) => edSort(r.summary),
    cell: (r) => <EdCell ed={r.summary} waitText="회원 채점을 마치면" />,
  },
  {
    key: "full",
    head: "정밀본",
    width: "9.5rem",
    nowrap: true,
    value: (r) => edText(r.full),
    sort: (r) => edSort(r.full),
    cell: (r) => <EdCell ed={r.full} waitText="회원 채점을 마치면" />,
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
    key: "graded",
    head: "채점 완료",
    width: "7.5rem",
    nowrap: true,
    hide: "lg",
    value: (r) => r.graded ?? "",
    cell: (r) => <When at={r.graded} />,
  },
];

const listFilters: Filter<LRow>[] = [
  { id: "round", label: "진단명", options: rounds.map((v) => ({ value: v, label: v })), match: (r, x) => r.round === x },
  {
    id: "grade",
    label: "학년",
    options: [...new Set(reportRowsAll.map((r) => r.grade))].sort().map((v) => ({ value: v, label: v })),
    match: (r, x) => r.grade === x,
  },
  {
    id: "member",
    label: "회원 채점",
    options: ["없음", "채점 중", "채점 완료"].map((v) => ({ value: v, label: v })),
    match: (r, x) => memberText(r.member) === x,
  },
  {
    id: "full",
    label: "정밀본",
    options: [
      { value: "plan", label: "발행 예정" },
      { value: "sent", label: "발행됨" },
      { value: "wait", label: "대기" },
    ],
    match: (r, x) => r.full.k === x,
  },
  { id: "created", label: "생성일", options: periodOptions, match: (r, x) => inPeriod(r.created, x) },
];

function List({ slug }: { slug: string }) {
  const router = useRouter();
  const saved = slug === "schedule/saved";
  const plan = saved ? after : before;
  const now = saved ? "2026-10-12 10:04" : NOW;
  const all: LRow[] = reportRowsAll.map((r) => ({ ...r, ...editionsOf(r, plan, now) }));
  const [tab, setTab] = useState<ListTab>(slug === "done" ? "done" : "wait");
  const [chosen, setChosen] = useState<string[]>([]);
  const both = (r: LRow) => r.summary.k === "sent" && r.full.k === "sent";
  const tabs: { id: ListTab; label: string; rows: LRow[] }[] = [
    { id: "wait", label: "발행 예정", rows: all.filter((r) => r.graded && !both(r)) },
    { id: "member", label: "회원 채점 대기", rows: all.filter((r) => !r.graded) },
    { id: "done", label: "발행 완료", rows: all.filter(both) },
    { id: "all", label: "전체", rows: all },
  ];
  const current = tabs.find((t) => t.id === tab)!;
  /* 고른 줄 가운데 요약본 · 정밀본이 아직 예정인 것 */
  const picked = current.rows.filter((r) => chosen.includes(r.id));
  const sumN = picked.filter((r) => r.summary.k === "plan").length;
  const fullN = picked.filter((r) => r.full.k === "plan").length;
  /* 일정을 바꿨을 때 정밀본이 바로 나간 줄 수 — 바꾸기 전에는 예정이었다 */
  const flushed = saved
    ? reportRowsAll.filter((r) => editionsOf(r, before, NOW).full.k === "plan" && editionsOf(r, after, now).full.k === "sent").length
    : 0;

  return (
    <>
      <PageHead
        title="리포트 승인"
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

      <Body>
        <div className="grid gap-3">
          {saved && (
            <div className="a2-panel px-4 py-3 a2-t-sm font-semibold" style={{ color: "var(--a2-ok)", borderColor: "var(--a2-ok)" }}>
              발행 일정을 바꿨습니다. 기다리던 리포트의 예정일을 다시 셌고, 새 일정으로 예정일이 지난 정밀본 {flushed}건은 바로
              발행했습니다.
            </div>
          )}

          {/* 발행 일정 — 요약본과 정밀본을 따로 */}
          <Panel
            title="발행 일정"
            actions={
              <button type="button" className="a2-btn a2-btn-sm" onClick={() => router.push(to("schedule"))}>
                일정 바꾸기
              </button>
            }
            flush
          >
            <div className="a2-form">
              <FormRow label="요약본">
                <span className="a2-t-sm font-semibold text-(--a2-ink)">{planText(plan.summary)}</span>
                <span className="a2-t-xs text-(--a2-ink-4)">
                  {plan.summary.days === 0
                    ? "A4 2면 · 무료 · 채점이 끝나면 바로 나갑니다"
                    : "A4 2면 · 무료 · 줄을 골라 「선택한 요약본 지금 발행」으로 먼저 낼 수 있습니다"}
                </span>
              </FormRow>
              <FormRow label="정밀본">
                <span className="a2-t-sm font-semibold text-(--a2-ink)">{planText(plan.full)}</span>
                <span className="a2-t-xs text-(--a2-ink-4)">A4 10면 · 줄을 골라 「선택한 정밀본 지금 발행」으로 먼저 낼 수 있습니다</span>
              </FormRow>
              <FormRow label="채점 완료란">
                <span className="a2-t-sm text-(--a2-ink-2)">
                  회원 채점이 없는 답안지는 AI 채점이 끝난 때, 회원 채점이 있는 답안지는 그 채점을 마친 때입니다.
                </span>
              </FormRow>
            </div>
          </Panel>
        </div>
      </Body>

      <DataTable
        key={tab}
        rows={current.rows}
        cols={listCols}
        filters={listFilters}
        getKey={(r) => r.id}
        rowLink
        pageSize={25}
        searchHint="응시번호 · 진단명"
        showCount={false}
        csv={{ name: "리포트 승인" }}
        selection={
          tab === "wait"
            ? {
                chosen,
                onToggle: (k) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k])),
                onToggleMany: (keys, on) =>
                  setChosen((c) => (on ? [...new Set([...c, ...keys])] : c.filter((x) => !keys.includes(x)))),
                labelOf: (r) => `응시번호 ${r.seat}`,
                blockedOf: (r) =>
                  r.summary.k === "plan" || r.full.k === "plan" ? null : "요약본 · 정밀본이 모두 나갔습니다",
              }
            : undefined
        }
        toolbarExtra={
          tab === "wait" ? (
            <span className="inline-flex gap-1.5">
              <button
                type="button"
                className="a2-btn a2-btn-sm"
                disabled={sumN === 0}
                onClick={() => router.push(to(`${ID_SUM}/publish`))}
              >
                선택한 요약본 지금 발행{sumN > 0 ? ` (${sumN})` : ""}
              </button>
              <button
                type="button"
                className="a2-btn a2-btn-sm a2-btn-primary"
                disabled={fullN === 0}
                onClick={() => router.push(to(`${ID}/publish`))}
              >
                선택한 정밀본 지금 발행{fullN > 0 ? ` (${fullN})` : ""}
              </button>
            </span>
          ) : undefined
        }
        empty="조건에 맞는 리포트가 없습니다."
      />

      {slug === "schedule" && <ScheduleDialog onClose={() => router.push(to())} onSave={() => router.push(to("schedule/saved"))} />}
    </>
  );
}

/* ───────────────────────── 발행 일정 바꾸기 창 ───────────────────────── */

const dayChoices = [0, 1, 3, 7];

function PlanPick({ name, value, onChange }: { name: string; value: Plan; onChange: (p: Plan) => void }) {
  return (
    <span className="grid w-full gap-2">
      <span className="flex flex-wrap gap-1.5">
        {dayChoices.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={value.days === d}
            className={`a2-btn a2-btn-sm ${value.days === d ? "a2-btn-primary" : ""}`}
            onClick={() => onChange({ ...value, days: d })}
          >
            {d === 0 ? "채점이 끝나는 대로" : `${d}일 뒤`}
          </button>
        ))}
      </span>
      <label className="flex items-center gap-2 a2-t-sm text-(--a2-ink-2)">
        발행 시각
        <select
          aria-label={`${name} 발행 시각`}
          className="a2-select"
          style={{ width: "8rem" }}
          disabled={value.days === 0}
          value={value.time}
          onChange={(e) => onChange({ ...value, time: e.target.value })}
        >
          <option value="09:00">오전 9시</option>
          <option value="12:00">낮 12시</option>
          <option value="14:00">오후 2시</option>
          <option value="18:00">오후 6시</option>
        </select>
        {value.days === 0 && <span className="a2-t-xs text-(--a2-ink-4)">바로 나가므로 시각을 고르지 않습니다</span>}
      </label>
    </span>
  );
}

export function ScheduleDialog({
  onClose,
  onSave,
  children,
}: {
  onClose: () => void;
  onSave: () => void;
  /** 두 판의 일정 아래에 더 둘 칸 — /design11이 「정밀본 보기」 이동 링크를 넣는다. 넘기지 않으면 없다 */
  children?: React.ReactNode;
}) {
  /* 요약본 1일 · 정밀본 3일로 고친 모습으로 연다 — 저장하면 그 뒤 목록으로 */
  const [summary, setSummary] = useState<Plan>(after.summary);
  const [full, setFull] = useState<Plan>(after.full);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="발행 일정 바꾸기"
        className="a2-panel flex max-h-[90vh] w-full max-w-3xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="a2-panel-head">
          <h2 className="a2-h">발행 일정 바꾸기</h2>
          <button type="button" className="a2-btn a2-btn-sm" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="overflow-y-auto">
          <div className="a2-form a2-form-lg">
            <FormRow label="요약본" req>
              <PlanPick name="요약본" value={summary} onChange={setSummary} />
            </FormRow>
            <FormRow label="정밀본" req>
              <PlanPick name="정밀본" value={full} onChange={setFull} />
            </FormRow>
            {children}
          </div>
          <ul className="grid gap-1 border-t border-(--a2-line) px-4 py-3 a2-t-sm text-(--a2-ink-2)">
            <li>· 이미 나간 요약본 · 정밀본은 그대로입니다.</li>
            <li>· 기다리는 리포트는 새 일정으로 예정일을 다시 셉니다. 새 일정으로 예정일이 이미 지난 것은 저장하자마자 나갑니다.</li>
            <li>· 정밀본이 요약본보다 먼저 나가지는 않습니다. 정밀본 일정이 더 빠르면 요약본과 함께 나갑니다.</li>
          </ul>
        </div>
        <div className="flex justify-end gap-1.5 border-t border-(--a2-line) px-4 py-3">
          <button type="button" className="a2-btn" onClick={onClose}>
            취소
          </button>
          <button type="button" className="a2-btn a2-btn-primary" onClick={onSave}>
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── 상세 ───────────────────────── */

function Detail({ slug }: { slug: string }) {
  const router = useRouter();
  const waiting = slug.startsWith(ID_WAIT);
  /* 요약본이 아직 예정인 리포트 — 일정은 요약본 1일 · 정밀본 3일 */
  const sumCase = slug.startsWith(ID_SUM);
  const plan = sumCase ? after : before;
  const published = slug === `${ID}/published`;
  const asking = slug === `${ID}/publish`;
  const sumPublished = slug === `${ID_SUM}/published`;
  const sumAsking = slug === `${ID_SUM}/publish`;
  const row = waiting ? rowsBefore[3] : sumCase ? rowsBefore[4] : rowsBefore[0];
  const here = sumCase ? ID_SUM : ID;
  const summary: Ed = sumPublished ? { k: "sent", at: "2026-10-12 10:12", how: "직접" } : row.summary;
  const full: Ed = published ? { k: "sent", at: "2026-10-12 10:12", how: "직접" } : row.full;

  return (
    <>
      <PageHead
        title={`응시번호 ${row.seat} · ${row.grade}`}
        back={
          <Link href={to()} className="a2-btn">
            ← 리포트 승인
          </Link>
        }
      />
      <Body>
        <div className="grid gap-3">
          {published && (
            <div className="a2-panel px-4 py-3 a2-t-sm font-semibold" style={{ color: "var(--a2-ok)", borderColor: "var(--a2-ok)" }}>
              정밀본을 발행했습니다. 보호자와 학생에게 알림이 갔습니다.
            </div>
          )}
          {sumPublished && (
            <div className="a2-panel px-4 py-3 a2-t-sm font-semibold" style={{ color: "var(--a2-ok)", borderColor: "var(--a2-ok)" }}>
              요약본을 발행했습니다. 보호자와 학생에게 알림이 갔습니다. 정밀본은 예정대로 나갑니다.
            </div>
          )}

          <Panel title="진단" flush>
            <div className="a2-form">
              <FormRow label="진단명">
                <span className="a2-t-sm text-(--a2-ink)">2026 파일럿 3회차 · 국어 · 수학 · 과학</span>
              </FormRow>
              <FormRow label="회원 채점">
                <MemberCell m={row.member} />
                {row.member.k === "none" && (
                  <span className="a2-t-xs text-(--a2-ink-4)">확신도 0.75 미만 문항이 없어 AI 점수로 확정되었습니다</span>
                )}
                {row.member.k === "doing" && (
                  <Link href="/design9/admin2/grading/members/2026-3-0412/grade" className="a2-btn a2-btn-sm">
                    회원 채점으로
                  </Link>
                )}
              </FormRow>
              <FormRow label="채점 완료">
                <span className="a2-mono a2-t-sm text-(--a2-ink)">{row.graded ?? "—"}</span>
                {!row.graded && <span className="a2-t-xs text-(--a2-ink-4)">회원 채점을 마치면 발행 일정이 시작됩니다</span>}
              </FormRow>
            </div>
          </Panel>

          <div className="grid gap-3 md:grid-cols-2">
            <EditionCard
              title="요약본"
              sub="A4 2면 · 무료"
              ed={summary}
              rule={planText(plan.summary)}
              action={
                summary.k === "plan" ? (
                  <button type="button" className="a2-btn a2-btn-primary" onClick={() => router.push(to(`${ID_SUM}/publish`))}>
                    요약본 지금 발행
                  </button>
                ) : null
              }
            />
            <EditionCard
              title="정밀본"
              sub="A4 10면 · 파일럿 무료"
              ed={full}
              rule={planText(plan.full)}
              action={
                full.k === "plan" && !sumCase ? (
                  <button type="button" className="a2-btn a2-btn-primary" onClick={() => router.push(to(`${ID}/publish`))}>
                    정밀본 지금 발행
                  </button>
                ) : null
              }
            />
          </div>
        </div>
      </Body>

      {(asking || sumAsking) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={() => router.push(to(here))}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${sumAsking ? "요약본" : "정밀본"} 지금 발행`}
            className="a2-panel w-full max-w-xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="a2-title">{sumAsking ? "요약본" : "정밀본"}을 지금 발행할까요?</h2>
            <p className="mt-2 a2-t-sm text-(--a2-ink-2)">
              응시번호 {row.seat} · 예정일{" "}
              <span className="a2-mono">{sumAsking ? "2026-10-13 09:00" : "2026-10-14 09:00"}</span>보다 먼저 나갑니다.
              보호자와 학생에게 알림이 가고, 발행한 뒤에는 되돌릴 수 없습니다.
              {sumAsking && " 정밀본은 예정대로 나갑니다."}
            </p>
            <div className="mt-5 flex justify-end gap-1.5">
              <button type="button" className="a2-btn" onClick={() => router.push(to(here))}>
                취소
              </button>
              <button type="button" className="a2-btn a2-btn-primary" onClick={() => router.push(to(`${here}/published`))}>
                지금 발행
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function EditionCard({
  title,
  sub,
  ed,
  rule,
  action,
}: {
  title: string;
  sub: string;
  ed: Ed;
  rule: string;
  action?: React.ReactNode;
}) {
  return (
    <Panel title={title} meta={sub} flush>
      <div className="a2-form">
        <FormRow label="상태">
          <EdCell ed={ed} waitText="회원 채점을 마치면 일정이 시작됩니다" />
        </FormRow>
        <FormRow label="일정">
          <span className="a2-t-sm text-(--a2-ink-2)">{rule}</span>
        </FormRow>
      </div>
      {action && <div className="flex justify-end border-t border-(--a2-line) px-3 py-2.5">{action}</div>}
    </Panel>
  );
}
