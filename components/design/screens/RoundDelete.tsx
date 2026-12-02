"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { roundStateLabels, roundStates, type Round } from "@/lib/admin";
import { n, pct, roundTone } from "@/lib/admin2";
import { gradeText } from "@/lib/blueprint";
import { designLinks } from "@/lib/designScreens";
import { seedForms } from "@/lib/formStore";
import { seedItems } from "@/lib/itemStore";
import {
  gradeFor,
  noteOf,
  periodOf,
  periodText,
  priceText,
  slotsFor,
  slotsOf,
  subjectsFor,
} from "@/lib/roundPlanStore";
import DataTable, { type Col, type Filter } from "@/components/admin2/DataTable";
import { Bar, Body, FormRow, PageHead, Panel, Status } from "@/components/admin2/ui";
import RoundNotes from "@/app/(admin2)/admin2/rounds/[id]/RoundNotes";
import ConsoleFrame, { ConsoleDialog } from "../ConsoleFrame";
import {
  blockedReason,
  formsOf,
  hush,
  onlyDeletable,
  remember,
  remembered,
  samplePlan,
  sampleRounds,
} from "./roundDeleteSample";

/**
 * 진단 회차 삭제(실제 주소 /admin2/rounds · /admin2/rounds/[id]) — 디자인(2026-12-01, /design8).
 *
 * 목록에서는 골라서, 상세에서는 하나를 지운다. **진행중 회차(응시 중 · 채점 중)는 어느 길로도 지우지
 * 못한다** — 목록은 체크가 꺼지고 상세는 단추가 꺼지며, 지우는 함수도 한 번 더 거른다(onlyDeletable).
 *
 * 표는 실제 조각(DataTable)이고 칸은 실제 목록(RoundsTable)과 같다. 상세는 실제 화면(RoundPlanView)이
 * 저장소를 읽으므로 값을 넘겨 다시 세운 사본이다 — 삭제 말고는 눌러도 바뀌지 않는다.
 */

const to = designLinks("round-delete-list");
const bad = { color: "var(--a2-danger)" };

const doneText = (list: Round[]) =>
  list.length === 1 ? `「${list[0].label}」를 삭제했습니다.` : `회차 ${list.length}개를 삭제했습니다.`;

/* ───────────────────────── 삭제 확인 창 ───────────────────────── */

function DeleteDialog({
  targets,
  onDelete,
  onClose,
}: {
  targets: Round[];
  onDelete: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sum = (get: (r: Round) => number) => targets.reduce((t, r) => t + get(r), 0);
  const forms = sum((r) => formsOf(r.id).length);
  const submitted = sum((r) => r.submitted);
  const graded = sum((r) => r.graded);
  const published = sum((r) => r.published);

  return (
    <ConsoleDialog
      wide
      title={targets.length === 1 ? "이 회차를 삭제할까요?" : `회차 ${targets.length}개를 삭제할까요?`}
      actions={
        <>
          <button type="button" className="a2-btn" autoFocus onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className="a2-btn a2-btn-primary"
            style={{ background: "var(--a2-danger)", borderColor: "var(--a2-danger)" }}
            onClick={onDelete}
          >
            {targets.length === 1 ? "삭제" : `${targets.length}개 삭제`}
          </button>
        </>
      }
    >
      <ul className="max-h-48 divide-y divide-(--a2-line) overflow-y-auto border border-(--a2-line)">
        {targets.map((r) => (
          <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 px-2.5 py-1.5">
            <b className="text-(--a2-ink)">{r.label}</b>
            <span>{roundStates[r.state].label}</span>
            <span className="a2-mono ml-auto text-(--a2-ink-3)">
              {r.opensOn} – {r.closesOn}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-3 font-bold text-(--a2-ink)">함께 지워지는 것</p>
      <ul className="mt-1 grid gap-0.5">
        <li>· 응시 기간 · 응시료 · 회차 공지 · 회차 기록</li>
        <li>· 편성한 검사지 {forms > 0 ? `${forms}벌` : "— 없음"}</li>
        {submitted > 0 ? (
          <li className="font-bold" style={bad}>
            · 제출한 답안 {n(submitted)}건 · 채점 {n(graded)}건 · 발행한 보고서 {n(published)}건
          </li>
        ) : (
          <li>· 제출한 답안 — 없음</li>
        )}
      </ul>
      <p className="mt-2 text-(--a2-ink-3)">문항 은행의 문항은 지워지지 않습니다.</p>

      <p className="a2-note mt-3" style={{ borderLeftColor: "var(--a2-danger)" }}>
        <b style={bad}>삭제하면 되돌릴 수 없습니다.</b>
      </p>
    </ConsoleDialog>
  );
}

/* ───────────────────────── 목록 ───────────────────────── */

const TWO = ["2026-1", "2025-4"];
const FREE = onlyDeletable(sampleRounds.map((r) => r.id));

type ListView = { chosen?: string[]; asking?: boolean; gone?: string[]; notice?: string };

const byIds = (ids: string[]) => sampleRounds.filter((r) => ids.includes(r.id));

/** 주소로 굳힌 모습. 「목록」(빈 꼬리)만 이 탭에서 지워 본 것을 이어받는다 */
const listViews: Record<string, ListView> = {
  selected: { chosen: TWO },
  all: { chosen: FREE },
  confirm: { chosen: TWO, asking: true },
  done: { gone: TWO, notice: doneText(byIds(TWO)) },
  running: { gone: FREE },
};

const filters: Filter<Round>[] = [
  {
    id: "state",
    label: "상태",
    options: roundStateLabels.map((l) => ({ value: l, label: l })),
    match: (r, v) => roundStates[r.state].label === v,
  },
];

const cols: Col<Round>[] = [
  {
    key: "label",
    head: "회차",
    width: "11rem",
    nowrap: true,
    value: (r) => r.label,
    cell: (r) => (
      <Link href={to(r.id)} className="font-semibold text-(--a2-ink)">
        {r.label}
      </Link>
    ),
  },
  {
    key: "state",
    head: "상태",
    width: "12rem",
    nowrap: true,
    csv: (r) => roundStates[r.state].label,
    cell: (r) => (
      <>
        <Status tone={roundTone[r.state]}>{roundStates[r.state].label}</Status>
        {blockedReason(r.state) && (
          <span className="ml-2 a2-t-xs text-(--a2-ink-3)">
            {r.state === "grading" ? "채점 중" : "응시 중"}이라 삭제 불가
          </span>
        )}
      </>
    ),
  },
  {
    key: "period",
    head: "응시 기간",
    width: "12rem",
    nowrap: true,
    value: (r) => r.opensOn,
    csv: (r) => `${r.opensOn} – ${r.closesOn}`,
    cell: (r) => (
      <span className="a2-mono a2-t-sm">
        {r.opensOn} – {r.closesOn}
      </span>
    ),
  },
  {
    key: "plan",
    head: "편성",
    width: "7rem",
    nowrap: true,
    csv: (r) => planText(r),
    cell: (r) => (
      <span className={`a2-t-sm ${formsOf(r.id).length === 0 ? "text-(--a2-ink-4)" : ""}`}>{planText(r)}</span>
    ),
  },
  {
    key: "submitted",
    head: "제출",
    width: "8rem",
    nowrap: true,
    value: (r) => pct(r.submitted, r.target),
    cell: (r) =>
      r.target ? <Bar value={r.submitted} total={r.target} /> : <span className="text-(--a2-ink-4)">—</span>,
  },
];

function planText(r: Round) {
  const mine = formsOf(r.id);
  return mine.length === 0
    ? "아직 없음"
    : `${mine.filter((f) => f.state === "confirmed").length}/${mine.length} 확정`;
}

export function RoundDeleteList({ state }: { state: string }) {
  return <RoundList key={state} view={listViews[state]} />;
}

function RoundList({ view }: { view?: ListView }) {
  const [gone, setGone] = useState<string[]>(() => view?.gone ?? (view ? [] : remembered().gone));
  const [notice, setNotice] = useState<string | null>(() => view?.notice ?? (view ? null : remembered().said));
  const [chosen, setChosen] = useState<string[]>(view?.chosen ?? []);
  const [asking, setAsking] = useState(view?.asking ?? false);

  /* 굳힌 모습에서 상세로 들어가도 이어지게 — 그 모습을 지금 것으로 삼는다 */
  useEffect(() => {
    if (view) remember(view.gone ?? []);
    else hush();
  }, [view]);

  const rows = useMemo(() => sampleRounds.filter((r) => !gone.includes(r.id)), [gone]);
  const free = rows.filter((r) => !blockedReason(r.state));
  const running = rows.length - free.length;
  const targets = free.filter((r) => chosen.includes(r.id));

  const remove = () => {
    const next = [...gone, ...onlyDeletable(chosen)];
    remember(next);
    setGone(next);
    setNotice(doneText(targets));
    setChosen([]);
    setAsking(false);
  };

  return (
    <ConsoleFrame at="/admin2/rounds">
      <PageHead
        title="진단 회차"
        actions={
          <>
            <Link href="/admin2/forms" className="a2-btn">
              진단별 문항관리
            </Link>
            <Link href="/admin2/rounds/new" className="a2-btn a2-btn-primary">
              회차 생성
            </Link>
          </>
        }
      />
      <Body>
        {notice && (
          <p role="status" className="a2-note mb-3" style={{ borderLeftColor: "var(--a2-ok)" }}>
            <b>{notice}</b>
          </p>
        )}
        <DataTable
          rows={rows}
          cols={cols}
          getKey={(r) => r.id}
          rowLink
          filters={filters}
          searchHint="회차 이름"
          empty="조건에 맞는 회차가 없습니다."
          selection={{
            chosen,
            labelOf: (r) => r.label,
            blockedOf: (r) => blockedReason(r.state),
            onToggle: (key) =>
              setChosen((v) => (v.includes(key) ? v.filter((k) => k !== key) : [...v, ...onlyDeletable([key])])),
            onToggleMany: (keys, on) =>
              setChosen((v) => {
                const rest = v.filter((k) => !keys.includes(k));
                return on ? [...rest, ...onlyDeletable(keys)] : rest;
              }),
          }}
          toolbarExtra={
            <>
              {targets.length > 0 && (
                <span className="a2-t-sm text-(--a2-ink-2)">
                  <b className="a2-num text-(--a2-ink)">{targets.length}</b>개 선택
                  {targets.length === free.length && running > 0 && (
                    <span className="text-(--a2-ink-3)"> · 진행중 {running}개 제외</span>
                  )}
                </span>
              )}
              <button
                type="button"
                className="a2-btn a2-btn-sm a2-btn-danger"
                disabled={targets.length === 0}
                title={targets.length === 0 ? "삭제할 회차를 먼저 선택해 주세요" : undefined}
                onClick={() => setAsking(true)}
              >
                선택 삭제
              </button>
            </>
          }
        />
      </Body>
      {asking && targets.length > 0 && (
        <DeleteDialog targets={targets} onDelete={remove} onClose={() => setAsking(false)} />
      )}
    </ConsoleFrame>
  );
}

/* ───────────────────────── 상세 ───────────────────────── */

export function RoundDeleteDetail({ state }: { state: string }) {
  const [id, tail] = state.split("/");
  const round = sampleRounds.find((r) => r.id === id)!;
  /* 상세에서 지운 뒤의 모습은 목록이다 */
  return tail === "done" ? (
    <RoundList key={state} view={afterDetail} />
  ) : (
    <RoundDetail key={state} round={round} ask={tail === "confirm"} />
  );
}

const afterDetail: ListView = { gone: ["2026-1"], notice: doneText(byIds(["2026-1"])) };

function RoundDetail({ round, ask }: { round: Round; ask: boolean }) {
  const router = useRouter();
  /* 뒤로 가기로 지운 회차에 돌아온 때 — 굳힌 확인 창 주소는 늘 열린다 */
  const [missing] = useState(() => !ask && remembered().gone.includes(round.id));
  const [asking, setAsking] = useState(ask);
  const [notes, setNotes] = useState({ notice: noteOf(undefined), caution: noteOf(undefined) });

  const blocked = blockedReason(round.state);
  const plan = samplePlan(round);
  const period = periodOf(plan);
  const slots = slotsOf(round.id, seedForms, seedItems, slotsFor(plan));

  const remove = () => {
    if (onlyDeletable([round.id]).length === 0) return;
    remember([...remembered().gone, round.id], doneText([round]));
    /* 뒤로 가기가 지운 회차로 돌아가지 않게 갈아 끼운다 */
    router.replace(to());
  };

  if (missing) {
    return (
      <ConsoleFrame at="/admin2/rounds">
        <PageHead
          title="회차를 찾지 못했습니다"
          actions={
            <Link href={to()} className="a2-btn">
              회차 목록
            </Link>
          }
        />
        <Body>
          <p className="a2-t-sm text-(--a2-ink-2)">삭제한 회차입니다.</p>
        </Body>
      </ConsoleFrame>
    );
  }

  return (
    <ConsoleFrame at="/admin2/rounds">
      <PageHead
        title={round.label}
        actions={
          <>
            {blocked && (
              <span id="round-delete-why" className="mr-1 a2-t-sm text-(--a2-ink-3)">
                {blocked}
              </span>
            )}
            <Link href="/admin2/items" className="a2-btn">
              문항 은행
            </Link>
            <Link href={to()} className="a2-btn">
              회차 목록
            </Link>
            <button
              type="button"
              className="a2-btn a2-btn-danger"
              disabled={blocked != null}
              aria-describedby={blocked ? "round-delete-why" : undefined}
              title={blocked ?? undefined}
              onClick={() => setAsking(true)}
            >
              삭제
            </button>
          </>
        }
      />
      <Body>
        <div className="grid gap-3">
          <Panel title="편성표" flush>
            <div className="a2-form">
              {slots.map((s) => (
                <FormRow key={s.key} label={s.subject}>
                  <span className="a2-num a2-t-md font-bold text-(--a2-ink)">{s.picked.length}</span>
                  <span className="a2-t-sm text-(--a2-ink-3)">문항</span>
                  <span className="a2-num a2-t-md font-bold text-(--a2-ink)">
                    {s.picked.reduce((sum, i) => sum + i.points, 0)}
                  </span>
                  <span className="a2-t-sm text-(--a2-ink-3)">점</span>
                  <span className="ml-auto">
                    <button type="button" className="a2-btn a2-btn-sm" aria-label={`${s.label} 열기`}>
                      열기
                    </button>
                  </span>
                </FormRow>
              ))}
            </div>
          </Panel>

          <Panel title="진단 과목 편성" flush>
            <div className="a2-form">
              <FormRow label="학년">
                <span className="a2-t-sm text-(--a2-ink-2)">{gradeText(gradeFor(plan))}</span>
              </FormRow>
              <FormRow label="진단 과목">
                <span className="a2-t-sm text-(--a2-ink-2)">{subjectsFor(plan).join(" · ")}</span>
              </FormRow>
            </div>
          </Panel>

          <Panel title="응시 기간" meta={periodText(plan)} flush>
            <div className="a2-form">
              {(
                [
                  ["시작", period.opensOn, period.opensAt],
                  ["마감", period.closesOn, period.closesAt],
                ] as const
              ).map(([label, day, time]) => (
                <FormRow key={label} label={label} req>
                  <input
                    type="date"
                    className="a2-input a2-mono"
                    style={{ maxWidth: "11rem" }}
                    aria-label={`응시 ${label}일`}
                    defaultValue={day}
                  />
                  <input
                    type="time"
                    className="a2-input a2-mono"
                    style={{ maxWidth: "8rem" }}
                    aria-label={`응시 ${label} 시각`}
                    defaultValue={time}
                  />
                </FormRow>
              ))}
            </div>
          </Panel>

          <Panel title="응시료" meta={priceText(plan)} flush>
            <div className="a2-form">
              <FormRow label="정가" req hint="0원이면 무료 회차입니다. 파일럿 회차가 그렇습니다.">
                <input
                  className="a2-input a2-num"
                  style={{ maxWidth: "10rem" }}
                  aria-label="응시료 정가"
                  defaultValue={plan.price ? n(plan.price) : ""}
                  placeholder="0"
                />
                <span className="a2-t-sm text-(--a2-ink-3)">원</span>
              </FormRow>
              <FormRow label="할인가" hint="비우면 정가 그대로 받습니다.">
                <input
                  className="a2-input a2-num"
                  style={{ maxWidth: "10rem" }}
                  aria-label="응시료 할인가"
                  defaultValue={plan.salePrice != null ? n(plan.salePrice) : ""}
                  placeholder="비우면 정가"
                />
                <span className="a2-t-sm text-(--a2-ink-3)">원</span>
              </FormRow>
            </div>
          </Panel>

          <RoundNotes locked={round.state === "closed"} value={notes} onChange={setNotes} />

          <Panel title="회차 기록" meta="0건" flush>
            <p className="p-3 a2-t-sm text-(--a2-ink-4)">아직 열고 닫은 기록이 없습니다.</p>
          </Panel>
        </div>
      </Body>
      {asking && !blocked && (
        <DeleteDialog targets={[round]} onDelete={remove} onClose={() => setAsking(false)} />
      )}
    </ConsoleFrame>
  );
}
