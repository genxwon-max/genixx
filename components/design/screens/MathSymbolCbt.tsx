"use client";

import { useEffect, useRef, useState } from "react";
import { fitSlots } from "@/lib/answerSlots";
import { flattenSets, joinBlanks, type ExamSet, type Question } from "@/lib/exam";
import { slotQuestion, slotSet } from "@/lib/examDesign";
import { ExamSettings, type ExamPaper, type ExamTextScale } from "@/components/exam/ExamSession";
import ExamFrame from "../ExamFrame";
import { MATCH_REMAIN, NAME, Sheet, matchMeta, slotAt, slotBefore, slotOrder, slotScreens } from "./ExamSessions";

/**
 * CBT · 수학 기호 열기 / 닫기(실제 주소 /exam/session/paid) — 디자인 11(2026-12-07 요청).
 *
 * 쓰는 칸(단답형 · 서술형)에 키보드로 치기 어려운 수학 기호를 넣는 판이다.
 *   닫힘   문제 칸 오른쪽 아래(하단 바 바로 위)에 「수학 기호」 단추 하나
 *   열림   그 단추 위로 기호 판이 선다 — 연산 · 비교 · 분수와 거듭제곱 · 도형과 단위.
 *          기호를 누르면 **마지막으로 누른 답 칸의 커서 자리**에 들어간다. 「닫기」나 단추를 다시 누르면 접힌다
 *   쓴 뒤  기호가 섞인 식과 풀이가 답 칸에 남는다
 *
 * 문항은 예시다 — design10 음성 입력 CBT의 5번 자리에 수학 문항 하나를 끼웠다.
 */

const STEM = [
  "어떤 수에 3을 곱한 뒤 4를 빼었더니 20이 되었습니다.",
  "(1) 어떤 수를 □로 하여 식으로 나타내시오. ( [정답1] )",
  "(2) □를 구하는 풀이 과정을 쓰시오. {서술형1}",
].join("\n");

const fit = fitSlots(STEM, { response: { kind: "blanks", blanks: [] }, answers: [] }, {
  정답1: "□×3−4=20, 3×□−4=20",
  서술형1: "□×3=20+4=24\n□=24÷3=8",
});

const mathSet: ExamSet = {
  ...slotSet,
  id: "design-math-symbol",
  nodes: [
    {
      ...slotSet.nodes[0],
      id: "design-math-symbol-1",
      stem: STEM,
      response: fit.response,
      sampleAnswer: fit.answers,
      scoring: ["(1) 식 — 1점", "(2) 거꾸로 계산해 8을 구하면 2점"],
    },
  ] as ExamSet["nodes"],
};
const mathQ: Question = {
  ...flattenSets([mathSet])[0],
  no: slotQuestion.no,
  subject: slotQuestion.subject,
  /* 음성 입력 단추는 이 화면의 말할 거리가 아니다 */
  dictate: false,
};

const swap = (x: Question) => (x === slotQuestion ? mathQ : x);
const order = slotOrder.map(swap);
const screens = slotScreens.map((sc) => sc.map(swap));

/** 기호 판 — 초등 수학에서 쓰는 것만 */
const groups: { name: string; keys: { k: string; label?: string; hint?: string }[] }[] = [
  {
    name: "연산",
    keys: [{ k: "+" }, { k: "−" }, { k: "×" }, { k: "÷" }, { k: "=" }, { k: "≠" }, { k: "(" }, { k: ")" }],
  },
  {
    name: "비교",
    keys: [{ k: "<" }, { k: ">" }, { k: "≤" }, { k: "≥" }, { k: "≒" }],
  },
  {
    name: "분수 · 거듭제곱",
    keys: [
      { k: "/", label: "a/b", hint: "분수 — 3/4처럼 씁니다" },
      { k: "²", label: "x²" },
      { k: "³", label: "x³" },
      { k: "√" },
      { k: "π" },
      { k: ".", label: "0.1", hint: "소수점" },
    ],
  },
  {
    name: "도형 · 단위",
    keys: [
      { k: "□" },
      { k: "○" },
      { k: "△" },
      { k: "∠" },
      { k: "°" },
      { k: "⊥" },
      { k: "∥" },
      { k: "%" },
      { k: "cm²" },
      { k: "m²" },
    ],
  },
];

/** React가 쥔 칸에 글을 끼운다 — 값 세터로 넣고 input 사건을 보내야 화면 상태도 따라온다 */
function insertInto(el: HTMLInputElement | HTMLTextAreaElement, text: string) {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  const next = el.value.slice(0, start) + text + el.value.slice(end);
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, next);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.focus();
  el.setSelectionRange(start + text.length, start + text.length);
}

const views: Record<string, { open: boolean; typed: boolean }> = {
  "": { open: false, typed: false },
  open: { open: true, typed: false },
  typed: { open: true, typed: true },
};

export default function MathSymbolCbt({ state }: { state: string }) {
  const v = views[state] ?? views[""];
  return (
    <ExamFrame name={NAME} subject="수학" clock={{ remain: MATCH_REMAIN, limitMin: matchMeta.limitMin }}>
      <Bench key={state} open={v.open} typed={v.typed} />
    </ExamFrame>
  );
}

/** 답 칸에 실제로 써지게 답을 쥔다 — 기호 판이 넣은 글도 여기로 들어온다 */
function Bench({ open, typed }: { open: boolean; typed: boolean }) {
  const [answers, setAnswers] = useState<Record<string, number | string>>(() =>
    typed ? { ...slotBefore, [mathQ.id]: joinBlanks(["□×3−4=20", "□×3=20+4=24\n□=24÷3=8"]) } : slotBefore,
  );
  const [gear, setGear] = useState(false);
  const [scale, setScale] = useState<ExamTextScale>("base");
  const [paper, setPaper] = useState<ExamPaper>("white");
  return (
    <>
      <Sheet
        order={order}
        open={order}
        padList={order}
        screens={screens}
        at={slotAt}
        answers={answers}
        lastLabel="제출하기"
        onAnswer={(q, value) => setAnswers((cur) => ({ ...cur, [q.id]: value }))}
        textScale={scale}
        paper={paper}
        /* 하단 바 왼쪽 끝 톱니바퀴(화면 설정)는 design10 CBT 그대로 둔다(2026-12-07 요청) */
        settings={
          <ExamSettings
            open={gear}
            onOpenChange={setGear}
            scale={scale}
            onScale={setScale}
            paper={paper}
            onPaper={setPaper}
            onExit={() => setGear(false)}
          />
        }
      />
      <SymbolPad startOpen={open} />
    </>
  );
}

function SymbolPad({ startOpen }: { startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const last = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [where, setWhere] = useState<string | null>(null);

  /* 마지막으로 누른 답 칸을 붙든다 — 기호 단추를 눌러도 그 칸에 들어가게 */
  useEffect(() => {
    const on = (e: FocusEvent) => {
      const t = e.target;
      if ((t instanceof HTMLInputElement && t.type === "text") || t instanceof HTMLTextAreaElement) {
        last.current = t;
        setWhere(t.getAttribute("aria-label"));
      }
    };
    document.addEventListener("focusin", on);
    /* 처음에는 첫 쓰는 칸을 잡아 둔다 */
    const first = document.querySelector<HTMLTextAreaElement>("main textarea");
    if (first) last.current = first;
    return () => document.removeEventListener("focusin", on);
  }, []);

  const put = (k: string) => {
    const el = last.current;
    if (el) insertInto(el, k);
  };

  return (
    <>
      {/* 문제 칸 오른쪽 아래(하단 바 바로 위 · 문항 이동 칸 왼쪽) — 열고 닫는 단추(2026-12-07 요청) */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`fixed bottom-[4.5rem] right-6 z-40 lg:right-[15.5rem] inline-flex h-10 items-center gap-2 rounded-[3px] border px-3.5 text-[13.5px] font-bold ${
          open ? "border-exam-text bg-exam-text text-white" : "border-exam-line bg-white text-exam-text hover:bg-exam-raised"
        }`}
      >
        <span className="text-[16px] leading-none">√x</span>
        수학 기호 {open ? "닫기" : "열기"}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="수학 기호"
          className="fixed bottom-[7.75rem] right-6 z-40 w-[40rem] lg:right-[15.5rem] rounded-[4px] border border-exam-line bg-white p-4 font-sans shadow-[0_12px_40px_rgba(15,23,42,0.18)]"
        >
          <div className="flex items-baseline justify-between">
            <p className="text-[14px] font-bold text-exam-text">수학 기호</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[12.5px] font-semibold text-exam-muted hover:text-exam-text"
            >
              닫기 ✕
            </button>
          </div>
          <p className="mt-1 text-[12px] text-exam-muted">
            누른 기호는 {where ? <b className="text-exam-text">「{where}」</b> : "마지막으로 누른 답 칸"}의 커서 자리에 들어갑니다.
          </p>

          <div className="mt-3 grid gap-2.5">
            {groups.map((g) => (
              <div key={g.name} className="flex items-start gap-3">
                <span className="w-[6.5rem] shrink-0 pt-2 text-[12px] font-semibold text-exam-muted">{g.name}</span>
                <span className="flex flex-wrap gap-1.5">
                  {g.keys.map((key) => (
                    <button
                      key={key.k}
                      type="button"
                      title={key.hint ?? key.k}
                      /* 누르는 순간 답 칸이 초점을 잃지 않게 — 커서 자리를 지킨다 */
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => put(key.k)}
                      className="grid h-9 min-w-9 place-items-center rounded-[3px] border border-exam-line bg-exam-panel px-2 font-serif text-[16px] text-exam-text hover:border-exam-text hover:bg-white"
                    >
                      {key.label ?? key.k}
                    </button>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
