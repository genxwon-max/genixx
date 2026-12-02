"use client";

import { useState } from "react";
import { checkStandardCode, codeSamples } from "@/lib/blueprint";
import type { UnitStandard } from "@/lib/curriculumUnits";
import { designLinks } from "@/lib/designScreens";
import { blankQuestion, unitStandards, type ItemDraft, type Question } from "@/lib/itemStore";
import { toneColor } from "@/lib/admin2";
import GrowTextarea from "@/components/admin2/GrowTextarea";
import ItemDetail from "@/app/(admin2)/admin2/items/[id]/ItemDetail";
import type { StandardFieldProps } from "@/app/(admin2)/admin2/items/[id]/QuestionEditor";
import ConsoleFrame from "../ConsoleFrame";
import { itemOf, s1, s2, s3, s4 } from "./ItemCard";

/**
 * 문항 출제 상세 · 성취기준 코드 여러 개(실제 주소 /admin2/items/[문항]) — 디자인(2026-12-01, /design8).
 *
 * 지금은 문항 하나에 코드 하나다. 시안은 코드와 내용을 한 줄로 묶어 줄을 더하고 뺀다.
 *   코드 추가         빈 줄을 하나 더한다. 코드를 여러 개 붙여 넣으면 줄이 나뉜다
 *   단원에서 고르기   고른 교과 단원의 성취기준을 펴고 체크한 것만큼 줄이 생긴다
 *
 * 화면은 실제 조각(ItemDetail)이고 저장되지 않는다. 첫 줄은 실제 칸(standardCode · standardText)에, 둘째 줄부터는
 * 시안만의 값(more)에 든다 — 제출 문턱 · 단원을 바꿀 때 따라 들어가는 코드가 지금 셈 그대로 첫 줄을 본다.
 */

type Row = { code: string; text: string };
type MultiQuestion = Question & { more?: Row[] };

const rowsOf = (q: MultiQuestion): Row[] => [{ code: q.standardCode, text: q.standardText }, ...(q.more ?? [])];
const withRows = (q: Question, rows: Row[]): MultiQuestion => {
  const [first = { code: "", text: "" }, ...more] = rows;
  return { ...q, standardCode: first.code, standardText: first.text, more };
};

const isEmpty = (r: Row) => !r.code.trim() && !r.text.trim();
/** 괄호가 있든 없든 같은 코드로 본다 */
const bare = (code: string) => code.replace(/[[\]\s]/g, "");
const sameCode = (a: string, b: string) => bare(a) !== "" && bare(a) === bare(b);

/** 붙여 넣은 글에 든 코드들 */
const CODES = /\[?\d{1,2}[가-힣]{1,4}\d?-?\d{2}-\d{2}\]?/g;

function StandardRows({ q, band, disabled, standards, onChange, pickerOpen = false }: StandardFieldProps & { pickerOpen?: boolean }) {
  const rows = rowsOf(q);
  const [picking, setPicking] = useState(pickerOpen);
  /* 방금 더한 줄 — 그 줄의 코드 칸에 커서를 둔다 */
  const [added, setAdded] = useState(-1);
  const write = (next: Row[]) => onChange(withRows(q, next));
  const textOf = (code: string) => standards.find((s) => sameCode(s.code, code))?.text ?? "";
  /** 손으로 적은 내용은 덮지 않는다 */
  const filled = (r: Row, code: string): Row => {
    const auto = !r.text.trim() || standards.some((s) => s.text === r.text);
    const text = textOf(code);
    return { code, text: auto && text ? text : r.text };
  };

  const setCode = (k: number, value: string) => {
    const [head = "", ...rest] = value.match(CODES) ?? [];
    if (rest.length === 0) return write(rows.map((r, n) => (n === k ? filled(r, value) : r)));
    write([
      ...rows.slice(0, k),
      filled(rows[k], head),
      ...rest.map((code) => ({ code, text: textOf(code) })),
      ...rows.slice(k + 1),
    ]);
  };
  const remove = (k: number) => {
    setAdded(-1);
    write(rows.filter((_, n) => n !== k));
  };
  const toggle = (s: UnitStandard, on: boolean) => {
    setAdded(-1);
    if (!on) return write(rows.filter((r) => !sameCode(r.code, s.code)));
    write([...rows.filter((r) => !isEmpty(r)), { code: s.code, text: s.text ?? "" }]);
  };

  const issueOf = (r: Row, k: number) => {
    if (!r.code.trim()) return k > 0 || r.text.trim() ? "코드를 적거나 이 줄을 삭제해 주세요." : "";
    if (rows.some((x, n) => n < k && sameCode(x.code, r.code))) return "위와 같은 코드입니다.";
    const check = checkStandardCode(r.code, band);
    return check.ok ? "" : check.why;
  };

  return (
    <>
      {rows.map((r, k) => {
        const issue = issueOf(r, k);
        return (
          <div key={k}>
            <div
              className="a2-cell-split"
              style={{ gridTemplateColumns: disabled ? "9rem minmax(0, 1fr)" : "9rem minmax(0, 1fr) 4.25rem" }}
            >
              <input
                className="a2-input a2-input-lg a2-mono self-center"
                value={r.code}
                disabled={disabled}
                autoFocus={k === added}
                list={standards.length > 0 ? `standards-${q.id}` : undefined}
                onChange={(e) => setCode(k, e.target.value)}
                placeholder={`예) ${codeSamples[band][0]}`}
                aria-invalid={!!issue}
                aria-label={`성취기준 코드 ${k + 1}`}
              />
              <GrowTextarea
                line
                className="a2-textarea a2-textarea-lg"
                value={r.text}
                disabled={disabled}
                onChange={(e) => write(rows.map((x, n) => (n === k ? { ...x, text: e.target.value } : x)))}
                placeholder="성취기준 내용"
                aria-label={`성취기준 내용 ${k + 1}`}
              />
              {!disabled && (
                <div className="flex items-center justify-center">
                  <button
                    type="button"
                    className="a2-btn a2-btn-sm"
                    disabled={rows.length === 1 && isEmpty(r)}
                    aria-label={`성취기준 ${k + 1} 삭제`}
                    onClick={() => remove(k)}
                  >
                    삭제
                  </button>
                </div>
              )}
            </div>
            {issue && (
              <p className="a2-hint" style={{ color: toneColor.danger }}>
                {issue}
              </p>
            )}
          </div>
        );
      })}

      {standards.length > 0 && (
        <datalist id={`standards-${q.id}`}>
          {standards.map((s) => (
            <option key={s.code} value={s.code}>
              {s.text}
            </option>
          ))}
        </datalist>
      )}

      {!disabled && (
        <div className="a2-cell-pad flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="a2-btn a2-btn-sm"
            onClick={() => {
              setAdded(rows.length);
              write([...rows, { code: "", text: "" }]);
            }}
          >
            + 코드 추가
          </button>
          <button
            type="button"
            className="a2-btn a2-btn-sm"
            disabled={standards.length === 0}
            title={standards.length === 0 ? "교과 단원을 먼저 고르세요" : undefined}
            aria-expanded={picking}
            onClick={() => setPicking((v) => !v)}
          >
            단원에서 고르기 {picking ? "▲" : "▼"}
          </button>
        </div>
      )}

      {!disabled && picking && standards.length > 0 && (
        <div className="grid gap-2 bg-(--a2-raised) px-3 py-3">
          {standards.map((s) => (
            <label key={s.code} className="a2-choice items-start">
              <input
                type="checkbox"
                className="mt-1"
                checked={rows.some((r) => sameCode(r.code, s.code))}
                onChange={(e) => toggle(s, e.target.checked)}
              />
              <span className="a2-mono flex-none">{s.code}</span>
              <span className="font-normal text-(--a2-ink-2)">{s.text}</span>
            </label>
          ))}
        </div>
      )}
    </>
  );
}

/* ───────────────────────── 예시 — 3학년 국어 1학기 「생생하게 표현해요」 ───────────────────────── */

const unit = unitStandards(itemOf([s1]));
const pick = (...ks: number[]): Row[] => ks.map((k) => ({ code: unit[k].code, text: unit[k].text ?? "" }));
const draftOf = (q: Question, over: Partial<ItemDraft> = {}) => itemOf([q], { id: "IT-D8-01", ...over });

const blank = { ...blankQuestion([], "choice", { level: "S1" as const }), id: "q1" };
const samples: Record<string, ItemDraft> = {
  "": draftOf(withRows(s1, pick(2, 3, 0))),
  one: draftOf(withRows(s1, pick(2))),
  empty: draftOf(withRows(blank, [])),
  added: draftOf(withRows(s1, [...pick(2, 3), { code: "", text: "" }])),
  picker: draftOf(withRows(s1, pick(2, 3))),
  wrong: draftOf(
    withRows(s1, [...pick(2), { code: "[6국05-04]", text: "" }, { code: "4국5-5", text: "" }, ...pick(2)]),
  ),
  set: itemOf([withRows(s1, pick(2, 3)), withRows(s2, pick(2)), withRows(s3, pick(2, 0, 1)), withRows(s4, pick(2, 3))], {
    id: "IT-D8-02",
  }),
  locked: draftOf(withRows(s1, pick(2, 3, 0)), { state: "submitted" }),
};

const listHref = designLinks("authoring-dates")();

export default function StandardCodes({ state }: { state: string }) {
  const item = samples[state] ?? samples[""];
  return (
    <ConsoleFrame at="/admin2/authoring">
      <ItemDetail
        key={state}
        id={item.id}
        demo={item}
        backHref={listHref}
        openQuestion={state === "set" ? "q3" : undefined}
        standardField={(p) => <StandardRows {...p} key={p.q.id} pickerOpen={state === "picker"} />}
      />
    </ConsoleFrame>
  );
}
