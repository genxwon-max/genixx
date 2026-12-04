"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { designLinks } from "@/lib/designScreens";
import {
  bandOf,
  bands,
  measuredAxes,
  slots,
  templateGrades,
  type Band,
  type TemplateGrade,
} from "@/lib/reportAssets";
import { seedTemplateRows } from "@/lib/reportAssetStore";
import { axes } from "@/lib/result";
import DataTable, { type Col, type Filter } from "@/components/admin2/DataTable";
import { AddSlotDialog } from "@/components/admin2/TemplateBoard";
import { FormRow, PageHead, Status, Tab, Tag } from "@/components/admin2/ui";
import ConsoleFrame, { ConsoleDialog } from "../ConsoleFrame";
import { inPeriod, periodOptions } from "./pilotRows";

/**
 * 해석 템플릿 — 항목(유형)을 추가 · 수정 · 삭제하고, 칸이 100개 넘게 있다고 보고 다시 짠 목록
 * (design9, 2026-12-04 요청). 실제 주소 /admin2/reports/templates.
 *
 * 지금 화면(/design/admin2/reports/templates)과 다른 것
 *   항목 관리   「항목 관리」 화면을 새로 둔다. 항목(유형 판정 · 강하게 나타난 축 · … · 운영자가 더한 항목)
 *               마다 리포트 제목 · 문구 나누는 기준 · 작성한 문구 · 조립 규칙을 한 줄로 보고, 줄 끝의
 *               「수정」 · 「삭제」로 고치고 지운다. 예전에는 더한 항목만 그 칸의 상세에서 지울 수 있었다
 *   목록        상태 탭(전체 · 빈 칸 · 수정됨 · 기본 문구)과 개수, 거르개에 발현 밴드 · 수정일,
 *               칸에 「생성일자」 · 「수정일자」(고친 사람은 싣지 않는다), 줄을 골라 「기본 문구로 되돌리기」
 *
 * 예시 칸은 120개 — 기본 항목 여섯(학년 넷 × 20칸 = 80)과 운영자가 더한 두 항목
 * (「선생님 한마디」 축 × 밴드 9칸 × 4 = 36, 「다음 진단 안내」 1칸 × 4 = 4). 오늘은 2026-10-12 10:00.
 */

const to = designLinks("template-types");
const AT = "/admin2/reports/templates";
/** 칸 한 줄을 누르면 가는 상세 — 지금 화면의 디자인(한 칸)으로 잇는다 */
const DETAIL = "/design/admin2/reports/templates/top-e4-language-L3";

/* ───────────────────────── 예시 값 ───────────────────────── */

type TypeRow = {
  id: string;
  label: string;
  section: string;
  guide: string;
  byAxis: boolean;
  byBand: boolean;
  custom: boolean;
  /** 이 항목의 문단을 넣는 조립 규칙 */
  rule: string;
  createdAt: string;
  editedAt: string | null;
};

const ruleOf: Record<string, string> = {
  type: "R-01",
  top: "R-04",
  low: "R-05",
  unmeasured: "R-09",
  sources: "R-20",
  activity: "R-12",
};

const types0: TypeRow[] = [
  ...slots.map((s) => ({
    id: s.id,
    label: s.label,
    section: s.section,
    guide: s.guide,
    byAxis: s.byAxis,
    byBand: s.byBand,
    custom: false,
    rule: ruleOf[s.id] ?? "—",
    createdAt: "2026-09-01 09:00",
    editedAt: null,
  })),
  {
    id: "c-teacher",
    label: "선생님 한마디",
    section: "담당 전문가가 전하는 말",
    guide: "담당 전문가가 이번 진단에서 가장 눈여겨본 점을 한두 문장으로 적습니다.",
    byAxis: true,
    byBand: true,
    custom: true,
    rule: "R-40",
    createdAt: "2026-10-08 16:20",
    editedAt: null,
  },
  {
    id: "c-next",
    label: "다음 진단 안내",
    section: "다음 진단",
    guide: "다음 회차에 무엇을 다시 보게 되는지 한 문단으로 안내합니다.",
    byAxis: false,
    byBand: false,
    custom: true,
    rule: "R-41",
    createdAt: "2026-10-10 11:05",
    editedAt: null,
  },
];

type CellRow = {
  id: string;
  type: string;
  grade: TemplateGrade;
  axis: string | null;
  band: Band | null;
  title: string;
  text: string;
  state: "empty" | "seed" | "edited";
  createdAt: string | null;
  editedAt: string | null;
};

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const pad = (v: number) => String(v).padStart(2, "0");

function makeCells(): CellRow[] {
  const r = rng(808);
  /* 고친 날짜는 최근 40일 안 — 10월 12일에서 거꾸로 센다 */
  const when = () => {
    const back = Math.floor(r() * 40);
    const d = new Date(Date.UTC(2026, 9, 12 - back, 9 + Math.floor(r() * 9), Math.floor(r() * 60)));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  };
  /* 운영자가 더한 항목의 칸은 항목을 만든 10월 8일 뒤에 채웠다 */
  const lately = () =>
    `2026-10-${pad(9 + Math.floor(r() * 3))} ${pad(9 + Math.floor(r() * 9))}:${pad(Math.floor(r() * 60))}`;
  const seeded: CellRow[] = seedTemplateRows().map((x) => {
    const edited = !x.empty && r() < 0.18;
    return {
      id: x.id,
      type: x.slot,
      grade: x.grade,
      axis: x.axis,
      band: x.band,
      title: x.title,
      text: x.text,
      state: x.empty ? "empty" : edited ? "edited" : "seed",
      createdAt: x.empty ? null : "2026-09-01 09:00",
      editedAt: edited ? when() : null,
    };
  });
  const custom: CellRow[] = [];
  for (const g of templateGrades) {
    for (const a of measuredAxes) {
      for (const b of bands) {
        const filled = r() < 0.4;
        custom.push({
          id: `c-teacher-${g.id}-${a.id}-${b.id}`,
          type: "c-teacher",
          grade: g.id,
          axis: a.id,
          band: b.id,
          title: filled ? "선생님 한마디" : "",
          text: filled ? `${a.label} 축에서 답의 까닭을 끝까지 적은 모습이 눈에 띄었습니다.` : "",
          state: filled ? "edited" : "empty",
          createdAt: filled ? lately() : null,
          editedAt: filled && r() < 0.3 ? "2026-10-12 09:40" : null,
        });
      }
    }
    custom.push({
      id: `c-next-${g.id}`,
      type: "c-next",
      grade: g.id,
      axis: null,
      band: null,
      title: "다음 진단",
      text: "다음 회차에는 이번에 낮게 나온 축을 한 번 더 살펴봅니다.",
      state: "edited",
      createdAt: "2026-10-10 11:05",
      editedAt: null,
    });
  }
  return [...seeded, ...custom];
}

const cells0 = makeCells();

const typeOf = (list: TypeRow[], id: string) => list.find((t) => t.id === id);
const gradeShort = (g: TemplateGrade) => templateGrades.find((x) => x.id === g)?.short ?? g;
const axisLabel = (id: string) => axes.find((a) => a.id === id)?.label ?? id;

/** 「2026-10-12 14:10」을 두 줄로 */
/** 문구 나누는 기준 — 학년별 1개 · 재능 축별 · 발현 밴드별 · 재능 축 × 발현 밴드 */
function splitLabel(t: { byAxis: boolean; byBand: boolean }) {
  if (t.byAxis && t.byBand) return "재능 축 × 발현 밴드";
  if (t.byAxis) return "재능 축별";
  if (t.byBand) return "발현 밴드별";
  return "학년별 1개";
}

function When({ at }: { at: string | null }) {
  if (!at) return <span className="text-(--a2-ink-4)">—</span>;
  return <span className="a2-mono a2-t-xs text-(--a2-ink-2)">{at}</span>;
}

/* ───────────────────────── 화면 ───────────────────────── */

export default function TemplateTypes({ state }: { state: string }) {
  const types =
    state === "types/deleted"
      ? types0.filter((t) => t.id !== "c-teacher")
      : state === "types/edited"
        ? types0.map((t) =>
            t.id === "c-teacher"
              ? { ...t, label: "담당 전문가 한마디", editedAt: "2026-10-12 10:02" }
              : t,
          )
        : types0;

  return (
    <ConsoleFrame at={AT}>
      {state.startsWith("types") ? <Types state={state} types={types} /> : <Cells state={state} />}
    </ConsoleFrame>
  );
}

/* ── 문구 칸 목록 ── */

type TabId = "all" | "empty" | "edited" | "seed";

function Cells({ state }: { state: string }) {
  const router = useRouter();
  const resetDone = state === "reset/done";
  const preset = useMemo(
    () =>
      cells0
        .filter((c) => c.state === "edited" && !c.type.startsWith("c-"))
        .slice(0, 4)
        .map((c) => c.id),
    [],
  );
  const [tab, setTab] = useState<TabId>(state.startsWith("reset") ? "edited" : "all");
  const [chosen, setChosen] = useState<string[]>(state === "reset" ? preset : []);

  const rows = resetDone
    ? cells0.map((c) =>
        preset.includes(c.id)
          ? { ...c, state: "seed" as const, editedAt: null }
          : c,
      )
    : cells0;
  const tabs: { id: TabId; label: string; rows: CellRow[] }[] = [
    { id: "all", label: "전체", rows },
    { id: "empty", label: "빈 칸", rows: rows.filter((r) => r.state === "empty") },
    { id: "edited", label: "수정됨", rows: rows.filter((r) => r.state === "edited") },
    { id: "seed", label: "기본 문구", rows: rows.filter((r) => r.state === "seed") },
  ];
  const current = tabs.find((t) => t.id === tab)!;

  const cols: Col<CellRow>[] = [
    {
      key: "grade",
      head: "학년",
      width: "4.5rem",
      nowrap: true,
      value: (r) => gradeShort(r.grade),
      sort: (r) => templateGrades.findIndex((g) => g.id === r.grade),
      cell: (r) => (
        <span className="a2-t-sm font-semibold text-(--a2-ink-2)">{gradeShort(r.grade)}</span>
      ),
    },
    {
      key: "type",
      head: "항목",
      width: "9rem",
      nowrap: true,
      value: (r) => typeOf(types0, r.type)?.label ?? r.type,
      sort: (r) => types0.findIndex((t) => t.id === r.type),
      cell: (r) => {
        const t = typeOf(types0, r.type);
        return (
          <span className="inline-flex flex-col">
            <span className="font-semibold text-(--a2-ink)">{t?.label}</span>
            {t?.custom && <span className="a2-t-xs text-(--a2-accent)">추가한 항목</span>}
          </span>
        );
      },
    },
    {
      key: "axis",
      head: "재능 축",
      width: "6.5rem",
      nowrap: true,
      value: (r) => (r.axis ? axisLabel(r.axis) : ""),
      cell: (r) =>
        r.axis ? (
          <Tag>{axisLabel(r.axis)}</Tag>
        ) : (
          <span className="text-(--a2-ink-4)">모든 축</span>
        ),
    },
    {
      key: "band",
      head: "발현 밴드",
      width: "8rem",
      nowrap: true,
      value: (r) => (r.band ? `${r.band} ${bandOf(r.band).label}` : ""),
      cell: (r) =>
        r.band ? (
          <span>
            <span className="a2-mono a2-t-xs text-(--a2-ink-3)">{r.band}</span>{" "}
            <span className="a2-t-sm">{bandOf(r.band).label}</span>
          </span>
        ) : (
          <span className="text-(--a2-ink-4)">밴드 없음</span>
        ),
    },
    {
      key: "title",
      head: "제목",
      width: "9rem",
      nowrap: true,
      value: (r) => r.title,
      cell: (r) => (
        <Link href={DETAIL} className="font-semibold text-(--a2-ink)">
          {r.title || <span className="text-(--a2-ink-4)">제목 없음</span>}
        </Link>
      ),
    },
    {
      key: "text",
      head: "문구",
      width: "100%",
      clip: true,
      detail: true,
      value: (r) => r.text,
      cell: (r) =>
        r.text ? (
          <span title={r.text} className="a2-t-sm text-(--a2-ink-2)">
            {r.text}
          </span>
        ) : (
          <span className="a2-t-sm text-(--a2-ink-4)">아직 아무도 쓰지 않았습니다.</span>
        ),
    },
    {
      key: "state",
      head: "상태",
      width: "5.5rem",
      nowrap: true,
      value: (r) => (r.state === "empty" ? "빈 칸" : r.state === "edited" ? "수정됨" : "기본 문구"),
      cell: (r) =>
        r.state === "empty" ? (
          <Status tone="warn">빈 칸</Status>
        ) : r.state === "edited" ? (
          <Status tone="info">수정됨</Status>
        ) : (
          <Status tone="muted">기본 문구</Status>
        ),
    },
    {
      key: "created",
      head: "생성일자",
      width: "8.5rem",
      nowrap: true,
      value: (r) => r.createdAt ?? "",
      sort: (r) => r.createdAt ?? "",
      cell: (r) => <When at={r.createdAt} />,
    },
    {
      key: "at",
      head: "수정일자",
      width: "8.5rem",
      nowrap: true,
      value: (r) => r.editedAt ?? "",
      sort: (r) => r.editedAt ?? "",
      cell: (r) => <When at={r.editedAt} />,
    },
  ];

  const filters: Filter<CellRow>[] = [
    {
      id: "grade",
      label: "학년",
      options: templateGrades.map((g) => ({ value: g.id, label: g.label })),
      match: (r, v) => r.grade === v,
    },
    {
      id: "type",
      label: "항목",
      options: types0.map((t) => ({ value: t.id, label: t.label })),
      match: (r, v) => r.type === v,
    },
    {
      id: "axis",
      label: "재능 축",
      options: measuredAxes.map((a) => ({ value: a.id, label: a.label })),
      match: (r, v) => r.axis === v,
    },
    {
      id: "band",
      label: "발현 밴드",
      options: bands.map((b) => ({ value: b.id, label: `${b.id} ${b.label}` })),
      match: (r, v) => r.band === v,
    },
    {
      id: "at",
      label: "수정일",
      options: periodOptions,
      match: (r, v) => r.editedAt !== null && inPeriod(r.editedAt, v),
    },
  ];

  return (
    <>
      <PageHead
        title="해석 템플릿"
        actions={
          <>
            <Link href={to("types")} className="a2-btn">
              항목 관리
            </Link>
            <Link href={to("types/add")} className="a2-btn a2-btn-primary">
              항목 추가
            </Link>
          </>
        }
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

      {resetDone && (
        <div
          className="border-b border-(--a2-line) px-4 py-2.5 a2-t-sm font-semibold"
          style={{ color: "var(--a2-ok)" }}
        >
          칸 {preset.length}개를 기본 문구로 되돌렸습니다. 발행을 기다리는 리포트에도 기본 문구가
          들어갑니다.
        </div>
      )}

      <DataTable
        key={tab}
        rows={current.rows}
        cols={cols}
        filters={filters}
        getKey={(r) => r.id}
        rowLink
        pageSize={25}
        showCount={false}
        searchHint="문구 · 제목 · 항목"
        csv={{ name: "해석 템플릿" }}
        selection={{
          chosen,
          onToggle: (k) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k])),
          onToggleMany: (keys, on) =>
            setChosen((c) =>
              on ? [...new Set([...c, ...keys])] : c.filter((x) => !keys.includes(x)),
            ),
          labelOf: (r) => `${gradeShort(r.grade)} ${typeOf(types0, r.type)?.label ?? ""}`,
          blockedOf: (r) =>
            r.state !== "edited"
              ? "고친 칸만 되돌릴 수 있습니다"
              : r.type.startsWith("c-")
                ? "추가한 항목에는 기본 문구가 없습니다"
                : null,
        }}
        toolbarExtra={
          <button
            type="button"
            className="a2-btn a2-btn-sm"
            disabled={chosen.length === 0}
            onClick={() => router.push(to("reset"))}
          >
            기본 문구로 되돌리기{chosen.length > 0 ? ` (${chosen.length})` : ""}
          </button>
        }
        empty="조건에 맞는 칸이 없습니다."
      />

      <p className="border-t border-(--a2-line) px-4 py-2.5 a2-t-xs text-(--a2-ink-4)">
        고친 문구는 발행을 기다리는 리포트와 앞으로 조립하는 리포트에 들어가고, 이미 발행한 리포트는
        바뀌지 않습니다.
      </p>

      {state === "reset" && (
        <ConsoleDialog
          title={`칸 ${chosen.length}개를 기본 문구로 되돌릴까요?`}
          width="max-w-xl"
          actions={
            <>
              <button type="button" className="a2-btn" onClick={() => router.push(to())}>
                취소
              </button>
              <button
                type="button"
                className="a2-btn a2-btn-primary"
                onClick={() => router.push(to("reset/done"))}
              >
                되돌리기
              </button>
            </>
          }
        >
          고친 문구는 수정 이력에 남고, 발행을 기다리는 리포트에는 기본 문구가 들어갑니다. 이미
          발행한 리포트는 바뀌지 않습니다.
        </ConsoleDialog>
      )}
    </>
  );
}

/* ── 항목 관리 ── */

function Types({ state, types }: { state: string; types: TypeRow[] }) {
  const router = useRouter();
  const [, id, act] = state.split("/");
  const target = id ? typeOf(types0, id) : undefined;

  const countOf = (t: TypeRow) => {
    const mine = cells0.filter((c) => c.type === t.id);
    return { total: mine.length, filled: mine.filter((c) => c.state !== "empty").length };
  };

  const cols: Col<TypeRow>[] = [
    {
      key: "order",
      head: "차례",
      width: "3.5rem",
      nowrap: true,
      value: (t) => String(types.indexOf(t) + 1),
      sort: (t) => types.indexOf(t),
      cell: (t) => <span className="a2-num a2-t-sm text-(--a2-ink-3)">{types.indexOf(t) + 1}</span>,
    },
    {
      key: "label",
      head: "항목 이름",
      width: "11rem",
      nowrap: true,
      value: (t) => t.label,
      cell: (t) => (
        <span className="inline-flex flex-col">
          <span className="font-semibold text-(--a2-ink)">{t.label}</span>
          <span
            className="a2-t-xs"
            style={{ color: t.custom ? "var(--a2-accent)" : "var(--a2-ink-4)" }}
          >
            {t.custom ? "추가한 항목" : "기본 항목"}
          </span>
        </span>
      ),
    },
    {
      key: "section",
      head: "리포트 제목",
      width: "11rem",
      nowrap: true,
      value: (t) => t.section,
      cell: (t) => <span className="a2-t-sm">{t.section}</span>,
    },
    {
      key: "guide",
      head: "작성 안내",
      width: "100%",
      clip: true,
      value: (t) => t.guide,
      cell: (t) => (
        <span title={t.guide} className="a2-t-sm text-(--a2-ink-2)">
          {t.guide}
        </span>
      ),
    },
    {
      key: "split",
      head: "문구 나누는 기준",
      width: "11rem",
      nowrap: true,
      value: (t) => splitLabel(t),
      cell: (t) =>
        t.byAxis || t.byBand ? (
          <Tag>{splitLabel(t)}</Tag>
        ) : (
          <span className="a2-t-sm text-(--a2-ink-4)">학년별 1개</span>
        ),
    },
    {
      key: "cells",
      head: "작성한 문구",
      width: "6.5rem",
      nowrap: true,
      value: (t) => `${countOf(t).filled}/${countOf(t).total}`,
      sort: (t) => countOf(t).filled / countOf(t).total,
      cell: (t) => {
        const c = countOf(t);
        return (
          <span
            className="a2-num a2-t-sm font-bold"
            style={{ color: c.filled < c.total ? "var(--a2-warn)" : "var(--a2-ok)" }}
          >
            {c.filled}/{c.total}
          </span>
        );
      },
    },
    {
      key: "rule",
      head: "조립 규칙",
      width: "5.5rem",
      nowrap: true,
      value: (t) => t.rule,
      cell: (t) => <span className="a2-mono a2-t-xs">{t.rule}</span>,
    },
    {
      key: "created",
      head: "생성일자",
      width: "8.5rem",
      nowrap: true,
      value: (t) => t.createdAt,
      cell: (t) => <When at={t.createdAt} />,
    },
    {
      key: "at",
      head: "수정일자",
      width: "8.5rem",
      nowrap: true,
      value: (t) => t.editedAt ?? "",
      cell: (t) => <When at={t.editedAt} />,
    },
    {
      key: "act",
      head: "관리",
      width: "8rem",
      nowrap: true,
      value: () => "",
      cell: (t) => (
        <span className="inline-flex gap-1">
          <Link href={to(`types/${t.id}/edit`)} className="a2-btn a2-btn-sm">
            수정
          </Link>
          <Link
            href={to(`types/${t.id}/delete`)}
            className="a2-btn a2-btn-sm"
            style={{ color: "var(--a2-danger)" }}
          >
            삭제
          </Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHead
        title="해석 템플릿 · 항목 관리"
        back={
          <Link href={to()} className="a2-btn">
            ← 해석 템플릿
          </Link>
        }
        actions={
          <Link href={to("types/add")} className="a2-btn a2-btn-primary">
            항목 추가
          </Link>
        }
      />

      {(state === "types/deleted" || state === "types/edited") && (
        <div
          className="border-b border-(--a2-line) px-4 py-2.5 a2-t-sm font-semibold"
          style={{ color: "var(--a2-ok)" }}
        >
          {state === "types/deleted"
            ? "「선생님 한마디」 항목을 지웠습니다. 칸 36개와 조립 규칙 R-40이 함께 지워졌고, 발행을 기다리는 리포트 3건에서 이 문단이 빠졌습니다."
            : "「선생님 한마디」를 「담당 전문가 한마디」로 바꿨습니다. 발행을 기다리는 리포트에도 새 이름이 들어갑니다."}
        </div>
      )}

      <DataTable
        rows={types}
        cols={cols}
        getKey={(t) => t.id}
        showCount={false}
        noExport
        searchHint="항목 이름 · 리포트 제목"
        empty="항목이 없습니다."
      />

      <p className="border-t border-(--a2-line) px-4 py-2.5 a2-t-xs text-(--a2-ink-4)">
        차례는 리포트에 문단이 서는 차례입니다. 문구 나누는 기준은 만든 뒤에 바꿀 수 없습니다 — 바꾸려면
        지우고 다시 만듭니다.
      </p>

      {act === "edit" && target && (
        <EditTypeDialog
          t={target}
          onClose={() => router.push(to("types"))}
          onSave={() => router.push(to("types/edited"))}
        />
      )}
      {act === "delete" && target && (
        <DeleteTypeDialog
          t={target}
          cells={countOf(target)}
          onClose={() => router.push(to("types"))}
          onDelete={() => router.push(to("types/deleted"))}
        />
      )}
      {id === "add" && (
        <AddSlotDialog width="max-w-2xl" onSubmit={() => null} onClose={() => router.push(to("types"))} />
      )}
    </>
  );
}

function EditTypeDialog({
  t,
  onClose,
  onSave,
}: {
  t: TypeRow;
  onClose: () => void;
  onSave: () => void;
}) {
  const [label, setLabel] = useState(t.id === "c-teacher" ? "담당 전문가 한마디" : t.label);
  const [section, setSection] = useState(t.section);
  const [guide, setGuide] = useState(t.guide);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="항목 수정"
        className="a2-panel w-full max-w-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-(--a2-line) px-5 py-3.5">
          <h2 className="a2-h">항목 수정 · {t.label}</h2>
          <p className="mt-1 a2-t-sm text-(--a2-ink-3)">
            바꾼 이름과 제목은 발행을 기다리는 리포트와 앞으로 조립하는 리포트에 들어갑니다. 칸에 쓴
            문구는 그대로입니다.
          </p>
        </div>
        <div className="a2-form">
          <FormRow label="항목 이름" req>
            <input className="a2-input" value={label} onChange={(e) => setLabel(e.target.value)} />
          </FormRow>
          <FormRow label="리포트에 표시할 제목">
            <input
              className="a2-input"
              value={section}
              onChange={(e) => setSection(e.target.value)}
            />
          </FormRow>
          <FormRow label="작성 안내">
            <textarea
              className="a2-textarea"
              rows={2}
              value={guide}
              onChange={(e) => setGuide(e.target.value)}
            />
          </FormRow>
          <FormRow label="문구 나누는 기준" hint="만든 뒤에는 바꿀 수 없습니다.">
            <span className="a2-t-sm text-(--a2-ink-3)">
              {splitLabel(t)}
            </span>
          </FormRow>
        </div>
        <div className="flex justify-end gap-1.5 px-5 py-3.5">
          <button type="button" className="a2-btn" onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className="a2-btn a2-btn-primary"
            disabled={!label.trim()}
            onClick={onSave}
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteTypeDialog({
  t,
  cells,
  onClose,
  onDelete,
}: {
  t: TypeRow;
  cells: { total: number; filled: number };
  onClose: () => void;
  onDelete: () => void;
}) {
  const [sure, setSure] = useState(false);
  return (
    <ConsoleDialog
      title={`「${t.label}」 항목을 삭제할까요?`}
      width="max-w-2xl"
      actions={
        <>
          <button type="button" className="a2-btn" onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className="a2-btn a2-btn-primary"
            style={{ background: "var(--a2-danger)", borderColor: "var(--a2-danger)" }}
            disabled={!sure}
            onClick={onDelete}
          >
            삭제
          </button>
        </>
      }
    >
      <ul className="grid gap-1">
        <li>
          · 칸 {cells.total}개(문구를 쓴 칸 {cells.filled}개)와 조립 규칙 한 줄({t.rule})이 함께
          지워집니다.
        </li>
        <li>
          · 발행을 기다리는 리포트 3건에서 이 문단이 빠집니다. 이미 발행한 리포트는 바뀌지 않습니다.
        </li>
        {!t.custom && (
          <li style={{ color: "var(--a2-danger)" }}>
            · 기본 항목입니다. 지우면 모든 리포트에서 이 문단이 없어집니다.
          </li>
        )}
      </ul>
      <label className="a2-choice mt-3">
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
        지운 항목은 되돌릴 수 없다는 것을 확인했습니다.
      </label>
    </ConsoleDialog>
  );
}
