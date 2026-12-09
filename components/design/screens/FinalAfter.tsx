"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { designLinks } from "@/lib/designScreens";
import { Head, btnGo, cardBox } from "@/components/student/self";
import DashFrame from "../DashFrame";

/**
 * 최종 제출 뒤 안내 (실제 주소 /student/exams/[회차]/[학년]) — 디자인 15(2026-12-09 사용자 요청).
 *
 * 지금은 최종 제출하면 「제출이 완료됐다」만 보이고, 그다음에 무엇을 할지 · 결과가 언제 나오는지 ·
 * 어디서 보는지를 알 길이 없다. 제출 바로 뒤의 창과 진단 화면에 세 가지를 늘 같은 순서로 적는다.
 *   ① 결과는 언제 — 제출 → 채점 → 전문가 확인 → 발행. 지금 단계와 발행 예정일
 *   ② 어디서 보나 — 학생: 내 진단 → 이 진단 「결과 보기」 / 보호자: 홈 → 결과 리포트. 발행되면 보호자에게 문자 · 알림
 *   ③ 지금 할 일 — 내지 않은 학부모 설문 · 정답과 해설
 * 상태
 *   ""      최종 제출 바로 뒤의 창
 *   page    창을 닫은 뒤 · 진단 화면의 「결과까지」 칸
 *   ready   결과가 나온 뒤 · 같은 칸이 「결과 보기」로 바뀜
 * 날짜 · 발행까지 걸리는 날(7일)은 예시 값이다.
 */

const to = designLinks("final-after");
const answersHref = "/design/student/answers/2026-3/e4";
const resultHref = "/design/student/results/2026-3/e4";
const surveyHref = "/design2/survey/guardian";

const DIAG = "2026 4분기 초등 4학년 진단";
const SUBMITTED = "10월 11일(일) 15:20";
const DUE = "10월 20일(화)쯤";

type StepState = "done" | "now" | "wait";
const steps = (ready: boolean): { k: string; when: string; s: StepState }[] => [
  { k: "제출", when: "10.11", s: "done" },
  { k: "채점", when: ready ? "10.14" : "지금", s: ready ? "done" : "now" },
  { k: "전문가 확인", when: ready ? "10.19" : "", s: ready ? "done" : "wait" },
  { k: "리포트 발행", when: ready ? "10.20" : DUE.replace("쯤", ""), s: ready ? "done" : "wait" },
];

function Steps({ ready = false }: { ready?: boolean }) {
  const list = steps(ready);
  return (
    <ol className="grid grid-cols-4">
      {list.map((st, i) => (
        <li key={st.k} className="relative flex flex-col items-center text-center">
          {i > 0 && (
            <span
              aria-hidden
              className={`absolute right-1/2 top-[13px] h-[2px] w-full ${
                st.s === "wait" ? "bg-soft-line" : "bg-soft-primary"
              }`}
            />
          )}
          <span
            className={`relative z-10 flex size-7 items-center justify-center rounded-full text-[12px] font-bold ${
              st.s === "done"
                ? "bg-soft-primary text-white"
                : st.s === "now"
                  ? "border-2 border-soft-primary bg-white text-soft-primary"
                  : "border-2 border-soft-line bg-white text-slate-400"
            }`}
          >
            {st.s === "done" ? "✓" : i + 1}
          </span>
          <span
            className={`mt-1.5 text-[13px] font-semibold ${st.s === "wait" ? "text-slate-400" : "text-soft-ink"}`}
          >
            {st.k}
          </span>
          {st.when && (
            <span
              className={`text-[12px] tabular-nums ${st.s === "now" ? "font-semibold text-soft-primary" : "text-soft-muted"}`}
            >
              {st.when}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

function Where() {
  return (
    <ul className="grid gap-2 text-[14px] leading-snug text-soft-ink">
      <li className="flex gap-2">
        <b className="w-12 shrink-0 text-soft-muted">학생</b>
        <span>
          내 진단 → 이 진단 → <b>「결과 보기」</b>
        </span>
      </li>
      <li className="flex gap-2">
        <b className="w-12 shrink-0 text-soft-muted">보호자</b>
        <span>
          보호자 홈 → <b>「결과 리포트」</b>
        </span>
      </li>
      <li className="flex gap-2 text-soft-muted">
        <span aria-hidden className="w-12 shrink-0 text-center">
          🔔
        </span>
        <span>나오면 보호자에게 문자와 알림을 보냅니다.</span>
      </li>
    </ul>
  );
}

function Todo() {
  return (
    <ul className="grid gap-2">
      <li className="flex items-center justify-between gap-3 rounded-[10px] border border-amber-200 bg-amber-50 px-3.5 py-2.5">
        <span className="text-[14px] text-amber-950">
          <b>학부모 설문</b>을 아직 내지 않았습니다
          <span className="block text-[12.5px] text-amber-800">내면 리포트가 더 정확해집니다.</span>
        </span>
        <Link
          href={surveyHref}
          className="shrink-0 rounded-full bg-amber-500 px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-amber-600"
        >
          설문 내기
        </Link>
      </li>
      <li className="flex items-center justify-between gap-3 rounded-[10px] border border-soft-line px-3.5 py-2.5">
        <span className="text-[14px] text-soft-ink">
          <b>정답과 해설</b>은 지금 볼 수 있습니다
        </span>
        <Link
          href={answersHref}
          className="shrink-0 rounded-full border border-soft-line px-3.5 py-1.5 text-[13px] font-semibold text-soft-ink hover:bg-slate-50"
        >
          보기
        </Link>
      </li>
    </ul>
  );
}

const h3 = "mb-2.5 text-[13px] font-bold text-soft-primary";

/** 최종 제출 바로 뒤의 창 */
function DoneDialog({ onClose }: { onClose: () => void }) {
  const okRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="done-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-soft-ink/40 p-5"
    >
      <div className="w-full max-w-[30rem] rounded-[20px] bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
        <div className="text-center">
          <span
            aria-hidden
            className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-emerald-100 text-[22px] font-bold text-emerald-600"
          >
            ✓
          </span>
          <h2 id="done-title" className="text-[20px] font-bold text-soft-ink">
            최종 제출을 마쳤습니다
          </h2>
          <p className="mt-1 text-[13.5px] text-soft-muted">
            {DIAG} · {SUBMITTED}
          </p>
        </div>

        <section className="mt-6">
          <h3 className={h3}>① 결과는 언제 나오나요?</h3>
          <p className="mb-4 text-[15px] font-bold text-soft-ink">
            <span className="text-soft-primary">{DUE}</span> 나옵니다
          </p>
          <Steps />
        </section>

        <section className="mt-6 border-t border-soft-line pt-5">
          <h3 className={h3}>② 어디서 보나요?</h3>
          <Where />
        </section>

        <section className="mt-5 border-t border-soft-line pt-5">
          <h3 className={h3}>③ 지금 할 일</h3>
          <Todo />
        </section>

        <button
          ref={okRef}
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[3rem] w-full rounded-full bg-soft-primary text-[15px] font-semibold text-white transition-colors hover:bg-soft-primary-dark"
        >
          확인
        </button>
      </div>
    </div>
  );
}

/** 진단 화면 · 「결과까지」 칸 */
function Page({ ready }: { ready: boolean }) {
  return (
    <>
      <Head
        back={{ href: "/design/student/exams", label: "내 진단" }}
        title={DIAG}
        lead={`유료 진단 · 응시 기간 2026.10.06 ~ 2026.10.31`}
        right={
          <span
            className={`rounded-full px-3 py-1 text-[13px] font-semibold ${
              ready ? "bg-emerald-50 text-emerald-700" : "bg-soft-primary/10 text-soft-primary"
            }`}
          >
            {ready ? "결과 발행" : "결과 준비 중"}
          </span>
        }
      />

      <section className={`${cardBox} mt-7 p-6 sm:p-7`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-bold text-soft-primary">결과까지</p>
            <p className="mt-1 text-[19px] font-bold text-soft-ink">
              {ready ? (
                "결과가 나왔습니다"
              ) : (
                <>
                  <span className="text-soft-primary">{DUE}</span> 나옵니다
                </>
              )}
            </p>
            <p className="mt-1 text-[13.5px] text-soft-muted">
              {ready
                ? "10월 20일(화)에 발행했습니다. 보호자에게 문자와 알림을 보냈습니다."
                : `${SUBMITTED}에 최종 제출했습니다. 지금은 채점 중입니다.`}
            </p>
          </div>
          {ready && (
            <Link href={resultHref} className={btnGo}>
              결과 보기 →
            </Link>
          )}
        </div>
        <div className="mt-6">
          <Steps ready={ready} />
        </div>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <section className={`${cardBox} p-6`}>
          <h3 className={h3}>어디서 보나요?</h3>
          <Where />
        </section>
        <section className={`${cardBox} p-6`}>
          <h3 className={h3}>지금 할 일</h3>
          <Todo />
        </section>
      </div>

      <details className={`${cardBox} mt-4`}>
        <summary className="cursor-pointer px-5 py-4 text-[14px] font-semibold text-soft-ink sm:px-7">
          제출한 과목 · 설문 보기
        </summary>
        <div className="border-t border-soft-line px-5 py-5 text-[13.5px] text-soft-muted sm:px-7">
          국어 · 수학 · 과학 제출 · 학생 설문 제출 · 학부모 설문 미제출
        </div>
      </details>

      {!ready && (
        <p className="mt-4 text-[13px] text-soft-muted">
          발행 날짜가 늦어지면 이 칸과 문자로 다시 알려 드립니다.
        </p>
      )}
    </>
  );
}

export default function FinalAfter({ state }: { state: string }) {
  const router = useRouter();
  return (
    <DashFrame who="student" at="/student/exams" unread={2} bellHref="/design/student/alerts">
      <Page ready={state === "ready"} />
      {state === "" && <DoneDialog onClose={() => router.push(to("page"))} />}
    </DashFrame>
  );
}
