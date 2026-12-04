"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { answerText, type Question } from "@/lib/exam";
import { designLinks } from "@/lib/designScreens";
import {
  ReflectionStep,
  Submitted,
  isAnswered,
  type ExamView,
  type ReflectionSheet,
} from "@/components/exam/ExamSession";
import { watermarkOf } from "@/components/exam/ExamWatermark";
import ExamFrame from "../ExamFrame";
import { NAME, SEASON } from "./ExamSessions";
import { reflectPlan } from "./Cbt";

/**
 * CBT 제출한 뒤 해석 — 「세 물음」만 남긴 시안 (design9, 2026-12-04 요청).
 *
 * 지금 해석 칸(까닭 알약 여섯 · 더 하고 싶은 말)을 걷고, 문항 아래에 이 세 물음**만** 둔다.
 *
 *   이 문제 풀 때 다른 보기도 생각해 봤나요?   네, 다른 것도 봤어요 / 아니요, 바로 골랐어요
 *   이 답, 얼마나 자신 있었나요?               확실했어요 / 조금 자신 있었어요 / 잘 몰랐어요 / 찍었어요
 *   지금 다시 풀 수 있다면?                    같은 답 / 다른 답으로 바꿀래요 → 바꾸면 새 답 칸
 *
 * 첫 물음은 보기가 있는 객관식에만 묻는다. 서술형은 둘째 · 셋째 물음만, 새 답 칸은 글 칸이다.
 * 답을 내지 않은 문항은 「이 답」이 없으므로 「지금 다시 풀 수 있다면?」의 새 답 칸만 둔다.
 *
 * 틀은 응시 화면과 같다(ReflectionStep) — 문항 아래 칸만 바꿔 그린다. 새 답은 점수를 바꾸지 않는다.
 * 눌러 볼 수 있고, 저장되지 않는다.
 */

type Seen = "yes" | "no";
type Sure = "sure" | "some" | "unsure" | "guess";
type Again = "same" | "change";
type Pick3 = { seen?: Seen; sure?: Sure; again?: Again; next?: number | string };

const seenOptions: { id: Seen; text: string }[] = [
  { id: "yes", text: "네, 다른 것도 봤어요" },
  { id: "no", text: "아니요, 바로 골랐어요" },
];
const sureOptions: { id: Sure; text: string }[] = [
  { id: "sure", text: "확실했어요" },
  { id: "some", text: "조금 자신 있었어요" },
  { id: "unsure", text: "잘 몰랐어요" },
  { id: "guess", text: "찍었어요" },
];
const againOptions: { id: Again; text: string }[] = [
  { id: "same", text: "같은 답" },
  { id: "change", text: "다른 답으로 바꿀래요" },
];

const p = reflectPlan;
/* 예시 답안지에는 낸 서술형이 없다 — 글로 쓰는 서술형 하나에 답을 적어 둔다 */
const essayQ = p.open.find((q) => q.type === "essay" && !q.upload);
const answers: Record<string, number | string> = essayQ
  ? {
      ...p.answers,
      [essayQ.id]: "사탕 84개를 친구 7명에게 똑같이 나누어 주면 한 명이 몇 개씩 받을까요?",
    }
  : p.answers;
const firstChoice = p.open.find((q) => q.type === "choice" && isAnswered(q, answers[q.id]))!;
const firstEssay = essayQ && isAnswered(essayQ, answers[essayQ.id]) ? essayQ : undefined;
const firstBlank = p.open.find((q) => !isAnswered(q, answers[q.id]));
const screenOf = (q: Question | undefined) =>
  Math.max(0, q ? p.screens.findIndex((sc) => sc.includes(q)) : 0);

/** 상태마다 굳혀 둔 고름 */
function initialPicks(state: string): Record<string, Pick3> {
  const c = firstChoice.id;
  const orig = answers[c] as number;
  switch (state) {
    case "answered":
      return { [c]: { seen: "yes", sure: "some", again: "same" } };
    case "change":
      return { [c]: { seen: "yes", sure: "unsure", again: "change" } };
    case "change/picked":
      return { [c]: { seen: "yes", sure: "unsure", again: "change", next: orig === 0 ? 1 : 0 } };
    case "essay":
      return firstEssay ? { [firstEssay.id]: { sure: "some", again: "change" } } : {};
    default:
      return {};
  }
}

const isChoice = (q: Question, value: unknown) => q.type === "choice" && typeof value === "number";

/** 세 물음을 다 마친 문항 — 이동판이 검정으로 칠한다 */
function complete(q: Question, pk: Pick3 | undefined) {
  if (!pk) return false;
  const value = answers[q.id];
  if (!isAnswered(q, value)) return pk.next !== undefined && String(pk.next).trim() !== "";
  const needSeen = isChoice(q, value);
  if (needSeen && !pk.seen) return false;
  if (!pk.sure || !pk.again) return false;
  return pk.again === "same" || (pk.next !== undefined && String(pk.next).trim() !== "");
}

export default function ReflectThree({ state }: { state: string }) {
  const router = useRouter();
  const to = designLinks("cbt-reflect-three");
  const go = (slug: string) => router.push(to(slug));
  const [picks, setPicks] = useState<Record<string, Pick3>>(() => initialPicks(state));

  if (state === "done") {
    return (
      <ExamFrame name={NAME} subject={p.subject}>
        <Submitted title={p.title} />
      </ExamFrame>
    );
  }

  const set = (q: Question, patch: Partial<Pick3>) =>
    setPicks((all) => ({ ...all, [q.id]: { ...all[q.id], ...patch } }));

  const sheet: ReflectionSheet = {
    title: p.title,
    list: p.order,
    screens: p.screens,
    grouped: p.grouped,
    answers,
    marks: p.marks,
    reflectionPicks: {},
    reflections: {},
    reflect: () => {},
    pick: () => {},
    finish: () => go("done"),
  };
  const view: ExamView = {
    scale: "base",
    setScale: () => {},
    paper: "white",
    setPaper: () => {},
    open: false,
    setOpen: () => {},
  };

  const start =
    state === "essay"
      ? screenOf(firstEssay)
      : state === "blank"
        ? screenOf(firstBlank)
        : screenOf(firstChoice);

  return (
    <ExamFrame name={NAME} subject={p.subject}>
      <ReflectionStep
        key={state}
        sheet={sheet}
        watermark={watermarkOf(SEASON)}
        onLater={() => {}}
        view={view}
        initialIndex={start}
        blockAt="bottom"
        isDone={(q) => complete(q, picks[q.id])}
        renderBlock={(q) => (
          <ThreeBlock
            key={q.id}
            q={q}
            num={p.order.indexOf(q) + 1}
            pk={picks[q.id] ?? {}}
            set={(patch) => set(q, patch)}
          />
        )}
      />
    </ExamFrame>
  );
}

/**
 * 세 물음 — 자료 · 문항 두 칸 너비로 하단 바 위에 붙박인다(2026-12-04 요청). 위의 자료 · 문항만
 * 스크롤되고 이 칸은 움직이지 않는다. 높이를 줄이려고 세 물음을 가로로 나란히 세운다.
 */
function ThreeBlock({
  q,
  num,
  pk,
  set,
}: {
  q: Question;
  num: number;
  pk: Pick3;
  set: (patch: Partial<Pick3>) => void;
}) {
  const value = answers[q.id];
  const answered = isAnswered(q, value);
  const choice = isChoice(q, value);
  const done = complete(q, pk);
  /* 답을 내지 않은 문항은 새 답 칸만 — 「이 답」이 없다 */
  const showNext = !answered || pk.again === "change";

  return (
    <section className="font-myeongjo relative bg-exam-panel px-6 py-4 lg:px-10">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-sans text-[12px] font-bold text-exam-muted">{num}번 문항 되짚기</p>
        <span
          className={`font-sans text-[11.5px] font-bold ${done ? "text-emerald-700" : "text-exam-muted"}`}
        >
          {done ? "작성함" : "선택 · 비워 두어도 됩니다"}
        </span>
      </div>

      <div className="mt-2 grid gap-x-8 gap-y-4 lg:grid-cols-3">
        {answered && choice && (
          <Ask
            title="이 문제 풀 때 다른 보기도 생각해 봤나요?"
            options={seenOptions}
            value={pk.seen}
            onPick={(v) => set({ seen: v })}
          />
        )}
        {answered && (
          <Ask
            title="이 답, 얼마나 자신 있었나요?"
            options={sureOptions}
            value={pk.sure}
            onPick={(v) => set({ sure: v })}
          />
        )}
        {answered ? (
          <Ask
            title="지금 다시 풀 수 있다면?"
            options={againOptions}
            value={pk.again}
            onPick={(v) => set({ again: v, next: v === "same" ? undefined : pk.next })}
          />
        ) : (
          <p className="text-[14px] font-bold text-exam-text">지금 다시 풀 수 있다면?</p>
        )}
      </div>

      {showNext && (
        <div className="mt-3 border-l-2 border-exam-text pl-4">
          <p className="font-sans text-[12px] font-bold text-exam-muted">새 답</p>
          {q.type === "choice" ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {(q.choices ?? []).map((c, i) => {
                const first = choice && value === i;
                const on = pk.next === i;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    disabled={first}
                    onClick={() => set({ next: on ? undefined : i })}
                    title={c}
                    className={`${pill(on)} disabled:cursor-default disabled:opacity-40`}
                  >
                    {i + 1}번{first ? " · 처음 고른 답" : ""}
                  </button>
                );
              })}
            </div>
          ) : (
            <textarea
              rows={2}
              value={typeof pk.next === "string" ? pk.next : ""}
              onChange={(e) => set({ next: e.target.value })}
              placeholder={
                answered
                  ? `처음 쓴 답: ${answerText(q, value).slice(0, 40)}…`
                  : "지금 생각나는 답을 써 주세요"
              }
              aria-label="새 답"
              className="mt-2 w-full rounded-[2px] border border-exam-line bg-white px-3.5 py-2.5 text-[14px] leading-[1.8] text-exam-text outline-none placeholder:text-exam-muted/60 focus:border-exam-text"
            />
          )}
        </div>
      )}
    </section>
  );
}

const pill = (on: boolean) =>
  `rounded-full border px-3.5 py-2 text-left text-[13px] leading-[1.5] transition-colors ${
    on
      ? "border-exam-text bg-exam-text font-semibold text-white"
      : "border-exam-line bg-white text-exam-text/90 hover:border-exam-muted hover:bg-exam-raised"
  }`;

function Ask<T extends string>({
  title,
  options,
  value,
  onPick,
}: {
  title: string;
  options: { id: T; text: string }[];
  value: T | undefined;
  onPick: (v: T | undefined) => void;
}) {
  return (
    <div role="group" aria-label={title}>
      <p className="text-[14px] font-bold text-exam-text">{title}</p>
      {/* 같은 것을 다시 누르면 지워진다 */}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(on ? undefined : o.id)}
              className={pill(on)}
            >
              {o.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
