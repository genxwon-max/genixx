"use client";

import Link from "next/link";
import { useState } from "react";
import { designLinks } from "@/lib/designScreens";
import { PageHead, Tab } from "@/components/admin2/ui";
import DataTable, { type Col, type Filter } from "@/components/admin2/DataTable";
import ConsoleFrame, { ConsoleDialog } from "../ConsoleFrame";
import ReportSection from "./ReportSection";
import { Mini } from "./ReportBuilder";
import SectionForm, { written } from "./SectionForm";
import { dateCols, stamps } from "./criteriaDates";
import { DIRECT, fillable, rowsFrom, sourcesFor, unbound } from "./reportData";
import { PAPER, drawn, kindOf, kinds, widthOf, type Kind, type Sec, type Tpl } from "./reportLayout";
import { templates, tplOf, usedIn } from "./reportSections";

/**
 * 해석 템플릿 (실제 주소 /admin2/reports/templates) — 디자인 16(2026-12-12 요청).
 *
 * 지금까지는 「학년 × 축 × 밴드」마다 글 한 칸이 템플릿이었다. 이제 **리포트를 이루는 섹션 하나**가
 * 템플릿이다 — 글만이 아니라 막대 · 육각형 · 표 · 이미지까지 같은 목록에 선다.
 *
 * 글은 여기서 쓰지 않는다. 섹션마다 **써야 할 내용과 예시**를 적어 두면 AI가 작성 기준 · 지침 파일과
 * 함께 읽고 리포트마다 새로 쓴다(./ReportAiPrompt.tsx).
 *
 * 상태
 *   ""      섹션 목록
 *   add     섹션 추가 창 — 종류를 고르고, 글이면 AI 생성 · 변하지 않는 글, 그래프면 들어갈 값을 고른다
 *   [id]    섹션 하나 고치기 — 왼쪽 값, 오른쪽 종이에서 바로 본다
 */

const to = designLinks("section-templates");
const promptTo = designLinks("report-ai-prompt");
const rulesTo = designLinks("report-builder");
const AT = "/admin2/reports/templates";

type RowT = Tpl & { used: string[]; createdAt: string; updatedAt: string };
const days = ["2026-12-12", "2026-12-11", "2026-12-10", "2026-12-08"];
const rows: RowT[] = templates.map((t, i) => ({ ...t, used: usedIn(t.id), ...stamps(days[i % days.length], i + 11) })).reverse();

/** 무엇으로 채우나 — AI가 쓰면 AI 생성, 학생 값이 들어가는 그래프와 표는 학생 값, 나머지는 변하지 않음 */
const bys = ["AI 생성", "학생 값", "변하지 않음"];
const byOf = (r: RowT) =>
  r.mode === "AI" ? bys[0] : r.src !== DIRECT || r.text.includes("{{") ? bys[1] : r.kind === "space" ? "—" : bys[2];

const cols: Col<RowT>[] = [
  { key: "shape", head: "모양", width: "8rem", cell: (r) => <Mini tpl={r} width={104} height={58} /> },
  {
    key: "name",
    head: "이름",
    value: (r) => `${r.name} ${r.title}`,
    sort: (r) => r.name,
    cell: (r) => (
      <Link href={to(r.id)} className="font-semibold text-(--a2-ink) hover:underline">
        {r.name}
      </Link>
    ),
  },
  {
    key: "kind",
    head: "종류",
    width: "8.5rem",
    nowrap: true,
    value: (r) => kindOf(r.kind).label,
    cell: (r) => kindOf(r.kind).label,
  },
  { key: "part", head: "부분", width: "6rem", nowrap: true, value: (r) => r.part, cell: (r) => r.part },
  {
    key: "by",
    head: "내용",
    width: "9rem",
    value: (r) => `${byOf(r)} ${r.src === DIRECT ? "" : r.src}`,
    sort: byOf,
    cell: (r) => (
      <>
        {byOf(r)}
        {r.src !== DIRECT && <span className="block a2-t-xs text-(--a2-ink-3)">{r.src}</span>}
      </>
    ),
  },
  {
    key: "title",
    head: "제목",
    width: "5.5rem",
    nowrap: true,
    csv: (r) => (r.showTitle ? "표시" : "미표시"),
    sort: (r) => (r.showTitle ? 0 : 1),
    cell: (r) => (r.showTitle ? "표시" : <span className="text-(--a2-ink-4)">미표시</span>),
  },
  {
    key: "used",
    head: "쓰는 곳",
    width: "8rem",
    value: (r) => r.used.join(" · "),
    cell: (r) => (r.used.length ? r.used.join(" · ") : <span className="text-(--a2-ink-4)">—</span>),
  },
  ...dateCols<RowT>(),
];

const filters: Filter<RowT>[] = [
  {
    id: "part",
    label: "부분",
    options: [...new Set(templates.map((t) => t.part))].map((v) => ({ value: v, label: v })),
    match: (r, v) => r.part === v,
  },
  {
    id: "kind",
    label: "종류",
    options: kinds.map((k) => ({ value: k.id, label: k.label, group: k.group })),
    match: (r, v) => r.kind === v,
  },
  {
    id: "by",
    label: "내용",
    options: bys.map((v) => ({ value: v, label: v })),
    match: (r, v) => byOf(r) === v,
  },
  {
    id: "title",
    label: "제목",
    options: [
      { value: "on", label: "표시" },
      { value: "off", label: "미표시" },
    ],
    match: (r, v) => r.showTitle === (v === "on"),
  },
];

const groups = [...new Set(kinds.map((k) => k.group))];

export default function SectionTemplates({ state }: { state: string }) {
  const [group, setGroup] = useState("");
  const [fresh, setFresh] = useState<Tpl | null>(null);
  if (fresh) return <SectionEdit start={fresh} fresh />;
  if (state && state !== "add") return <SectionEdit key={state} start={tplOf(state)} />;
  const inGroup = (g: string) => rows.filter((r) => !g || kindOf(r.kind).group === g);
  return (
    <ConsoleFrame at={AT}>
      <PageHead
        title="해석 템플릿"
        actions={
          <>
            <Link href={promptTo()} className="a2-btn">
              AI 리포트 프롬프트
            </Link>
            <Link href={rulesTo()} className="a2-btn">
              조립 규칙
            </Link>
            <Link href={to("add")} className="a2-btn a2-btn-primary">
              섹션 추가
            </Link>
          </>
        }
        tabs={["", ...groups].map((g) => (
          <Tab key={g} label={g || "전체"} count={inGroup(g).length} active={group === g} onClick={() => setGroup(g)} />
        ))}
      />
      <DataTable
        rows={inGroup(group)}
        cols={cols}
        getKey={(r) => r.id}
        filters={filters}
        searchHint="이름 · 제목"
        showCount={false}
        rowLink
      />
      {state === "add" && <AddDialog onMake={setFresh} />}
    </ConsoleFrame>
  );
}

/** 종류마다 시작할 틀 — 기본 모양이 있으면 그것, 없으면 그 종류의 첫 섹션 */
const starterOf = (kind: string) =>
  (templates.find((t) => t.kind === kind && t.part === "기본 모양") ?? templates.find((t) => t.kind === kind))!;

function AddDialog({ onMake }: { onMake: (tpl: Tpl) => void }) {
  const [kind, setKind] = useState<Kind>("text");
  const [mode, setMode] = useState<Sec["mode"]>("AI");
  const [pick, setPick] = useState("");
  const write = written.includes(kind);
  const from = fillable.includes(kind) ? sourcesFor(kind) : [];
  const src = from.find((x) => x.id === pick)?.id ?? from[0]?.id;
  const make = () => {
    const base = starterOf(kind);
    onMake({
      ...base,
      id: "new",
      name: `새 ${kindOf(kind).label}`,
      part: base.part === "기본 모양" ? "요약" : base.part,
      mode: write ? mode : "고정",
      ask: "",
      colBy: base.cols.map(() => (write && mode === "AI" ? "AI 생성" : "변하지 않음")),
      text: kind === "text" && mode === "고정" ? "모든 리포트에 똑같이 나갈 글을 적습니다." : base.text,
      ...(src ? { src, rows: rowsFrom(kind, src) } : {}),
    });
  };
  return (
    <ConsoleDialog
      title="섹션 추가"
      width="max-w-[56rem]"
      actions={
        <>
          <Link href={to()} className="a2-btn">
            취소
          </Link>
          <button type="button" className="a2-btn a2-btn-primary" onClick={make}>
            {kindOf(kind).label} 만들기
          </button>
        </>
      }
    >
      <div className="max-h-[52vh] overflow-y-auto pr-1">
        {groups.map((g) => (
          <section key={g} className="mb-3">
            <h3 className="mb-1.5 a2-t-xs font-bold text-(--a2-ink-3)">{g}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {kinds
                .filter((k) => k.group === g)
                .map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    aria-pressed={kind === k.id}
                    onClick={() => setKind(k.id)}
                    className="grid justify-items-center gap-1.5 rounded-(--a2-radius) border p-2 hover:bg-(--a2-hover)"
                    style={
                      kind === k.id
                        ? { borderColor: "var(--a2-accent)", background: "var(--a2-accent-soft)" }
                        : { borderColor: "var(--a2-line)" }
                    }
                  >
                    <Mini tpl={starterOf(k.id)} width={150} height={84} />
                    <span className="a2-t-sm font-semibold text-(--a2-ink)">{k.label}</span>
                  </button>
                ))}
            </div>
          </section>
        ))}
      </div>
      {(write || src) && (
        <div className="mt-3 grid gap-3 border-t border-(--a2-line) pt-3">
          {write && (
            <div role="radiogroup" aria-label="글" className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["AI", "AI 생성", "써야 할 내용과 예시를 적으면 AI가 학생마다 새로 씁니다"],
                  ["고정", "변하지 않는 글", "적은 글이 모든 리포트에 똑같이 나갑니다"],
                ] as const
              ).map(([v, label, what]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={mode === v}
                  onClick={() => setMode(v)}
                  className="rounded-(--a2-radius) border p-3 text-left hover:bg-(--a2-hover)"
                  style={
                    mode === v
                      ? { borderColor: "var(--a2-accent)", background: "var(--a2-accent-soft)" }
                      : { borderColor: "var(--a2-line)" }
                  }
                >
                  <span className="block font-bold text-(--a2-ink)">{label}</span>
                  <span className="a2-t-xs text-(--a2-ink-3)">{what}</span>
                </button>
              ))}
            </div>
          )}
          {src && (
            <label className="flex items-center gap-3">
              <span className="a2-label">들어갈 값</span>
              <select className="a2-select !w-56" value={src} onChange={(e) => setPick(e.target.value)}>
                {from.map((x) => (
                  <option key={x.id}>{x.id}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
    </ConsoleDialog>
  );
}

/* ───────── 섹션 하나 ───────── */

function SectionEdit({ start, fresh = false }: { start: Tpl; fresh?: boolean }) {
  const [saved, setSaved] = useState<Tpl | null>(fresh ? null : start);
  const [sec, setSec] = useState<Tpl>(start);
  const set = (change: Partial<Sec>) => setSec((was) => ({ ...was, ...change }));
  const dirty = sec !== saved;
  const used = usedIn(start.id);
  const navy = sec.part === "표지";
  const ai = sec.mode === "AI";
  const left = unbound(sec);
  const bound = sec.src !== DIRECT;
  const row = "grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-2";

  return (
    <ConsoleFrame at={AT}>
      <PageHead
        title={sec.name || "이름 없음"}
        back={
          <Link href={to()} className="a2-btn">
            ← 해석 템플릿
          </Link>
        }
        actions={
          <Link href={rulesTo()} className="a2-btn">
            조립 규칙에서 쓰기
          </Link>
        }
      />
      <div className="grid lg:grid-cols-[24rem_minmax(0,1fr)]">
        <div className="border-r border-(--a2-line)">
          <section className="grid gap-2 border-b border-(--a2-line) px-3 py-3">
            <label className={row}>
              <span className="a2-label">이름</span>
              <input className="a2-input" value={sec.name} onChange={(e) => set({ name: e.target.value })} />
            </label>
            <label className={row}>
              <span className="a2-label">부분</span>
              <select className="a2-select" value={sec.part} onChange={(e) => set({ part: e.target.value })}>
                {[...new Set(templates.map((t) => t.part))].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <div className={row}>
              <span className="a2-label">종류</span>
              <span className="a2-t-sm">{kindOf(sec.kind).label}</span>
            </div>
            <div className={row}>
              <span className="a2-label">처음 너비</span>
              <span className="flex items-center gap-2">
                <input
                  type="range"
                  min={2}
                  max={12}
                  aria-label="처음 너비"
                  className="min-w-0 flex-1 accent-(--a2-accent)"
                  value={sec.w}
                  onChange={(e) => set({ w: Number(e.target.value) })}
                />
                <span className="a2-mono a2-t-sm w-12 text-right">{sec.w}칸</span>
              </span>
            </div>
            {drawn.includes(sec.kind) && (
              <div className={row}>
                <span className="a2-label">처음 높이</span>
                <span className="flex items-center gap-2">
                  <input
                    type="range"
                    min={40}
                    max={600}
                    step={4}
                    aria-label="처음 높이"
                    className="min-w-0 flex-1 accent-(--a2-accent)"
                    value={sec.h ?? 200}
                    onChange={(e) => set({ h: Number(e.target.value) })}
                  />
                  <span className="a2-mono a2-t-sm w-12 text-right">{sec.h}px</span>
                </span>
              </div>
            )}
          </section>
          <SectionForm sec={sec} onChange={set} />
        </div>

        {/* 종이에서 보는 크기 그대로 */}
        <div className="min-w-0 bg-(--a2-bg)">
          <div className="sticky top-(--a2-head) overflow-x-auto p-5">
            {(ai || bound) && (
              <p className="mx-auto mb-2 a2-t-sm text-(--a2-ink-3)" style={{ width: PAPER.w }}>
                예시로 본 모양입니다. 리포트에는{" "}
                {[bound && "학생의 실제 값", ai && "AI가 새로 쓴 글"].filter(Boolean).join("과 ")}이 들어갑니다.
              </p>
            )}
            <div
              className="mx-auto shadow-[var(--a2-shadow)]"
              style={{
                width: PAPER.w,
                padding: `44px ${PAPER.left}px`,
                background: navy ? "#1f3864" : "#fff",
                color: navy ? "#fff" : "#1b1b1b",
                wordBreak: "keep-all",
              }}
            >
              <div style={{ width: widthOf(sec.w), outline: sec.kind === "space" ? "1px dashed var(--a2-line-2)" : undefined }}>
                <ReportSection sec={sec} height={sec.h} dark={navy} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="sticky bottom-0 z-30 flex flex-wrap items-center justify-end gap-1.5 border-t border-(--a2-line) bg-white px-3 py-2.5">
        <span className="mr-auto a2-t-xs text-(--a2-ink-3)" aria-live="polite">
          {left
            ? `들어갈 값을 고르지 않은 항목이 ${left}개 있습니다`
            : dirty
              ? used.length
                ? `저장하면 ${used.join(" · ")}이 함께 바뀝니다`
                : "저장하지 않은 변경이 있습니다"
              : used.length
                ? `쓰는 곳 ${used.join(" · ")}`
                : "아직 쓰는 쪽이 없습니다"}
        </span>
        {saved ? (
          <button type="button" className="a2-btn" disabled={!dirty} onClick={() => setSec(saved)}>
            취소
          </button>
        ) : (
          <Link href={to()} className="a2-btn">
            취소
          </Link>
        )}
        <button
          type="button"
          className="a2-btn a2-btn-primary"
          disabled={!dirty || !sec.name.trim() || (ai && !sec.ask.trim()) || left > 0}
          onClick={() => setSaved(sec)}
        >
          저장
        </button>
      </div>
    </ConsoleFrame>
  );
}
