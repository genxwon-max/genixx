"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { designLinks } from "@/lib/designScreens";
import { PageSaveBar } from "@/components/admin2/EditGuard";
import { Body, PageHead, Panel } from "@/components/admin2/ui";
import ConsoleFrame from "../ConsoleFrame";
import ReportSection from "./ReportSection";
import { widthOf, type Sec } from "./reportLayout";
import { tplOf } from "./reportSections";
import { aiFiles, aiModels, aiSteps, aiVars, trialStudent, trials, type AiStep } from "./reportAi";

/**
 * 시스템 → AI 프롬프트 → AI 리포트 작성 — 디자인 16(2026-12-12 요청).
 *
 * 리포트의 글은 사람이 쓰지 않는다. 여기에 작성 기준과 지침 파일을 붙이면 AI가 그것을 읽고, 해석
 * 템플릿에 적힌 「써야 할 내용」과 「예시」를 확인한 뒤 섹션마다 글을 쓴다.
 *
 * 모양은 다른 AI 프롬프트 화면(/admin2/ai/[업무])과 같다 — AI 한 칸에 이름 · 모델 · 프롬프트 · 변수,
 * 맨 아래에 그 AI가 읽는 첨부 파일.
 *
 * 상태
 *   ""    AI 칸 — 위에서 아래로 돈다
 *   try   예시로 써 보기 — 읽은 것과 쓴 글을 나란히
 */

const to = designLinks("report-ai-prompt");
const templatesTo = designLinks("section-templates");
const AT = "/admin2/ai";

export default function ReportAiPrompt({ state }: { state: string }) {
  return <ConsoleFrame at={AT}>{state === "try" ? <Try /> : <Setup />}</ConsoleFrame>;
}

/* ───────── AI 칸 ───────── */

let made = 0;

function Setup() {
  const [saved, setSaved] = useState(aiSteps);
  const [steps, setSteps] = useState(aiSteps);
  const gone = missing(steps[0]);
  const move = (i: number, d: number) => {
    const out = [...steps];
    [out[i], out[i + d]] = [out[i + d], out[i]];
    setSteps(out);
  };
  return (
    <>
      <PageHead
        title="AI 리포트 프롬프트"
        actions={
          <>
            <Link href={templatesTo()} className="a2-btn">
              해석 템플릿
            </Link>
            <Link href={to("try")} className="a2-btn">
              예시로 써 보기
            </Link>
            <button
              type="button"
              className="a2-btn a2-btn-primary"
              onClick={() => setSteps([...steps, { id: `new-${++made}`, name: "", model: aiModels[0], prompt: "", files: [] }])}
            >
              + AI 추가
            </button>
          </>
        }
      />
      <Body className="grid gap-3">
        {steps.map((s, i) => (
          <StepCard
            key={s.id}
            step={s}
            at={i}
            last={i === steps.length - 1}
            onPatch={(p) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, ...p } : x)))}
            onMove={(d) => move(i, d)}
            onRemove={() => setSteps(steps.filter((x) => x.id !== s.id))}
          />
        ))}
        <PageSaveBar
          dirty={steps !== saved}
          onSave={() => setSaved(steps)}
          onCancel={() => setSteps(saved)}
          disabled={gone.length > 0}
        />
      </Body>
    </>
  );
}

/** 필수 변수는 1번 AI에서만 본다 — 2번부터는 앞 AI가 쓴 것을 받는다 */
const missing = (s: AiStep) => aiVars.filter((v) => v.must && !s.prompt.includes(v.key));
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))}KB` : `${(n / 1024 / 1024).toFixed(1)}MB`);

function StepCard({
  step,
  at,
  last,
  onPatch,
  onMove,
  onRemove,
}: {
  step: AiStep;
  at: number;
  last: boolean;
  onPatch: (p: Partial<AiStep>) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const gone = at === 0 ? missing(step) : [];
  const put = (key: string) => {
    const el = box.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    onPatch({ prompt: step.prompt.slice(0, a) + key + step.prompt.slice(b) });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + key.length, a + key.length);
    });
  };
  return (
    <Panel
      title={`${at + 1}번 AI`}
      meta={at > 0 ? `${at}번 AI의 결과를 받습니다` : undefined}
      actions={
        <>
          <button type="button" className="a2-btn a2-btn-sm" aria-label="위로" disabled={at === 0} onClick={() => onMove(-1)}>
            ↑
          </button>
          <button type="button" className="a2-btn a2-btn-sm" aria-label="아래로" disabled={last} onClick={() => onMove(1)}>
            ↓
          </button>
          <button type="button" className="a2-btn a2-btn-sm a2-btn-danger" disabled={at === 0 && last} onClick={onRemove}>
            지우기
          </button>
        </>
      }
    >
      <div className="grid gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="a2-input"
            style={{ maxWidth: "16rem" }}
            value={step.name}
            placeholder="이름"
            aria-label={`${at + 1}번 AI 이름`}
            onChange={(e) => onPatch({ name: e.target.value })}
          />
          <select
            className="a2-select w-auto"
            value={step.model}
            aria-label={`${at + 1}번 AI 모델`}
            onChange={(e) => onPatch({ model: e.target.value })}
          >
            {aiModels.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>

        <textarea
          ref={box}
          className="a2-textarea"
          rows={Math.min(20, Math.max(6, step.prompt.split("\n").length + 1))}
          value={step.prompt}
          placeholder="프롬프트"
          aria-label={`${at + 1}번 AI 프롬프트`}
          onChange={(e) => onPatch({ prompt: e.target.value })}
        />

        <details className="a2-note" style={{ borderLeftColor: gone.length ? "var(--a2-danger)" : "var(--a2-line-2)" }}>
          <summary className="cursor-pointer select-none">
            변수 {aiVars.length}개{at === 0 && <> · 필수 {aiVars.filter((v) => v.must).length}개</>}
            {gone.length > 0 && <b className="text-(--a2-danger)"> — {gone.map((v) => v.key).join(" ")} 누락</b>}
          </summary>
          <ul className="mt-2 grid gap-1">
            {aiVars.map((v) => (
              <li key={v.key} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <button
                  type="button"
                  className="a2-mono shrink-0 text-(--a2-accent) hover:underline"
                  aria-label={`${v.key} 넣기`}
                  onClick={() => put(v.key)}
                >
                  {v.key}
                </button>
                {at === 0 && v.must && (
                  <span className="shrink-0" style={{ color: gone.includes(v) ? "var(--a2-danger)" : "var(--a2-ok)" }}>
                    필수{gone.includes(v) && " · 누락"}
                  </span>
                )}
                <span className="min-w-0 text-(--a2-ink-3)">{v.desc}</span>
              </li>
            ))}
          </ul>
        </details>

        <div className="flex flex-wrap items-center gap-1.5">
          {step.files.map((x) => (
            <span key={x.id} className="a2-tag inline-flex items-center gap-1.5">
              {x.name}
              <span className="a2-num text-(--a2-ink-4)">{x.size}</span>
              <button
                type="button"
                aria-label={`${x.name} 지우기`}
                className="text-(--a2-ink-4) hover:text-(--a2-danger)"
                onClick={() => onPatch({ files: step.files.filter((y) => y.id !== x.id) })}
              >
                ×
              </button>
            </span>
          ))}
          <button type="button" className="a2-btn a2-btn-sm" onClick={() => pick.current?.click()}>
            파일 첨부
          </button>
          <input
            ref={pick}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              const next = [...(e.target.files ?? [])].map((x) => ({ id: `file-${++made}`, name: x.name, size: kb(x.size) }));
              if (next.length) onPatch({ files: [...step.files, ...next] });
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </Panel>
  );
}

/* ───────── 예시로 써 보기 ───────── */

const lengths = (sec: Sec) => (sec.rows.length ? sec.rows.map((r) => String(r.d ?? "").length) : [sec.text.length]);

function Try() {
  const [id, setId] = useState(trials[0].id);
  const tr = trials.find((x) => x.id === id)!;
  const tpl = tplOf(id);
  const out: Sec = { ...tpl, ...tr.out };
  const longest = Math.max(...lengths(out));
  const w = widthOf(tpl.w);
  return (
    <>
      <PageHead
        title="예시로 써 보기"
        back={
          <Link href={to()} className="a2-btn">
            ← AI 리포트 프롬프트
          </Link>
        }
      />
      <Body className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="섹션" className="flex flex-wrap gap-1">
            {trials.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={x.id === id}
                className={`a2-btn ${x.id === id ? "!border-(--a2-accent) !bg-(--a2-accent-soft) !text-(--a2-accent-2)" : ""}`}
                onClick={() => setId(x.id)}
              >
                {tplOf(x.id).name}
              </button>
            ))}
          </div>
          <span className="ml-auto a2-t-sm text-(--a2-ink-3)">예시 학생 {trialStudent}</span>
        </div>
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <Panel
            title="AI가 읽은 것"
            actions={
              <Link href={templatesTo(id)} className="a2-btn a2-btn-sm">
                템플릿 고치기
              </Link>
            }
          >
            <dl className="grid gap-4">
              <Item label="써야 할 내용">
                <p className="whitespace-pre-line a2-t-sm">{tpl.ask}</p>
              </Item>
              <Item label="예시">
                <Sheet w={w}>
                  <ReportSection sec={tpl} height={tpl.h} />
                </Sheet>
              </Item>
              <Item label="파일에서 따른 것">
                <ul className="grid gap-1.5 a2-t-sm">
                  {tr.read.map(([f, what]) => (
                    <li key={f + what}>
                      {what}
                      <span className="block a2-t-xs text-(--a2-ink-3)">{aiFiles.find((x) => x.id === f)!.name}</span>
                    </li>
                  ))}
                </ul>
              </Item>
              <Item label="학생 자료">
                <p className="a2-t-sm">{tr.used.join(" / ")}</p>
              </Item>
            </dl>
          </Panel>
          <Panel title="AI가 쓴 글">
            <div className="grid gap-4">
              <Sheet w={w}>
                <ReportSection sec={out} height={tpl.h} />
              </Sheet>
              <dl className="grid gap-4">
                <Item label="확인 결과">
                  <ul className="grid gap-1 a2-t-sm">
                    <li>써야 할 내용이 모두 들어 있습니다.</li>
                    <li>문항 번호와 점수가 채점 결과와 같습니다.</li>
                    <li>
                      가장 긴 글이 {longest}자로, 최대 {tpl.max}자 안입니다.
                    </li>
                    {tr.redo && <li style={{ color: "var(--a2-warn)" }}>{tr.redo}</li>}
                  </ul>
                </Item>
              </dl>
            </div>
          </Panel>
        </div>
      </Body>
    </>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="a2-label mb-1">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** 종이 위 너비 그대로 — 좁으면 옆으로 굴린다 */
function Sheet({ w, children }: { w: number; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border border-(--a2-line) bg-white p-4" style={{ color: "#1b1b1b", wordBreak: "keep-all" }}>
      <div style={{ width: w }}>{children}</div>
    </div>
  );
}
