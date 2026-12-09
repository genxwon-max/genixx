"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { designLinks } from "@/lib/designScreens";
import { btnGo, cardBox } from "@/components/student/self";
import DashFrame from "../DashFrame";

/**
 * 내 진단 · 진단 한 건 — 풀던 과목이 있으면 「이어서 풀기」부터 (실제 주소 /student/exams/[회차]/[학년])
 * — 디자인 15(2026-12-09 사용자 요청).
 *
 * 지금은 언어·기호를 풀다 멈춘 채로 수리·논리 「진단 시작」을 눌러도 그냥 새 과목이 열린다.
 * 바꾼 화면은
 *   · 풀던 과목이 있으면 다른 과목의 「진단 시작」을 눌렀을 때 창을 띄워 「이어서 풀기」부터 하라고 알린다
 *   · 창의 큰 단추는 풀던 과목 「이어서 풀기」, 작은 단추는 「닫기」
 *   · 카드에도 한 줄 — 「언어·기호를 마친 뒤 시작할 수 있어요」
 * 상태
 *   ""      응시 현황(풀던 과목 하나 · 미시작 둘)
 *   popup   「진단 시작」을 누른 뒤 뜨는 창
 * 학생 · 진단 이름 · 문항 수는 예시다.
 */

const to = designLinks("resume-first");

type Card = { name: string; total: number; limit: number; done: number; doing?: boolean };

const cards: Card[] = [
  { name: "언어·기호", total: 10, limit: 40, done: 3, doing: true },
  { name: "수리·논리", total: 16, limit: 40, done: 0 },
  { name: "자연·생태", total: 19, limit: 40, done: 0 },
];
const doing = cards.find((c) => c.doing)!;

function SubjectCard({ c }: { c: Card }) {
  const pct = Math.round((c.done / c.total) * 100);
  return (
    <li className={`${cardBox} flex flex-col p-5`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[17px] font-bold text-soft-ink">{c.name}</p>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
            c.doing ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-soft-muted"
          }`}
        >
          {c.doing ? "진행중" : "미시작"}
        </span>
      </div>
      <p className="mt-0.5 text-[12.5px] tabular-nums text-soft-muted">
        {c.total}문항 · {c.limit}분
      </p>
      <div className="mt-4">
        <div className="flex items-baseline justify-between text-[12px] tabular-nums">
          <span className="text-soft-muted">푼 문항</span>
          <span className="font-bold text-soft-ink">
            {c.done} / {c.total}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-soft-primary" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <p className="mt-4 min-h-[1.25rem] text-[12.5px] text-soft-muted">
        {c.doing ? "푸는 중 — 이어서 풀 수 있습니다" : `${doing.name}를 마친 뒤 시작할 수 있어요`}
      </p>
      <div className="mt-auto pt-3">
        {c.doing ? (
          <span className={`${btnGo} w-full`}>이어서 풀기</span>
        ) : (
          <Link href={to("popup")} className={`${btnGo} w-full`}>
            진단 시작
          </Link>
        )}
      </div>
    </li>
  );
}

function Board() {
  return (
    <div className="mx-auto w-full max-w-[61rem]">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-200 bg-amber-50 px-5 py-4 text-[14px] text-amber-900">
        <p>
          <b>보호자 김지은님</b>이 연 <b>김하늘</b> 학생 화면입니다. 시험은 아이가 직접 풀게 해 주세요.
        </p>
        <span className="rounded-full border border-amber-300 bg-white px-4 py-1.5 text-[13px] font-semibold">
          보호자 화면으로
        </span>
      </div>

      <p className="text-[13px] text-soft-muted">← 내 진단</p>
      <h1 className="mt-3 text-[28px] font-bold tracking-tight text-soft-ink">2026 겨울 · 초등 4학년</h1>
      <div className="mt-2 flex items-center justify-between border-b border-soft-line pb-5 text-[13px] text-soft-muted">
        <span>응시 기간 2026.12.01 ~ 2026.12.20</span>
        <span className="font-bold text-amber-600">● 진행 중</span>
      </div>

      <section className={`${cardBox} mt-7 p-7`}>
        <h2 className="border-l-[3px] border-soft-primary pl-2.5 text-[17px] font-bold text-soft-ink">
          진단 응시 현황
        </h2>
        <p className="mt-1.5 pl-3 text-[13px] text-soft-muted">
          과목은 한 번에 하나씩 풉니다. 풀던 과목을 마쳐야 다음 과목을 시작할 수 있어요.
        </p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {cards.map((c) => (
            <SubjectCard key={c.name} c={c} />
          ))}
        </ul>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-soft-line pt-6">
          <div>
            <p className="text-[14px] font-bold text-soft-ink">세 과목을 모두 제출해야 최종 제출할 수 있습니다.</p>
            <p className="mt-0.5 text-[12.5px] text-soft-muted">최종 제출 후에는 답안을 고칠 수 없습니다.</p>
          </div>
          <span className="rounded-[8px] border border-soft-line bg-slate-50 px-5 py-3 text-[14px] text-soft-muted">
            제출 완료 →
          </span>
        </div>
      </section>
    </div>
  );
}

/** 「진단 시작」을 누르면 — 풀던 과목부터. 바깥 · Esc · 「닫기」로 닫힌다 */
function ResumeDialog({ onClose }: { onClose: () => void }) {
  const goRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    goRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const left = doing.total - doing.done;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-soft-ink/40 p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[25rem] rounded-[20px] bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
        <div className="text-center">
          <span
            aria-hidden
            className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-amber-50 text-[22px]"
          >
            ✋
          </span>
          <h2 id="resume-title" className="text-[19px] font-bold text-soft-ink">
            풀던 과목부터 이어서 풀어 주세요
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-soft-muted">
            <b className="text-soft-ink">{doing.name}</b>를 풀다가 멈췄어요.
            <br />
            마치고 제출하면 다음 과목을 시작할 수 있어요.
          </p>
        </div>

        <div className="mt-5 rounded-[12px] bg-slate-50 px-4 py-3.5">
          <div className="flex items-center justify-between text-[14px]">
            <span className="font-bold text-soft-ink">{doing.name}</span>
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11.5px] font-bold text-amber-700">
              진행중
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-soft-primary"
              style={{ width: `${Math.round((doing.done / doing.total) * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 text-[12.5px] tabular-nums text-soft-muted">
            {doing.done} / {doing.total}문항 풂 · 남은 문항 {left}개
          </p>
        </div>

        <div className="mt-6 grid grid-cols-[1fr_2fr] gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[3rem] rounded-full border border-soft-line bg-white text-[15px] font-semibold text-soft-ink transition-colors hover:bg-slate-50"
          >
            닫기
          </button>
          <button
            ref={goRef}
            type="button"
            onClick={onClose}
            className="min-h-[3rem] rounded-full bg-soft-primary text-[15px] font-semibold text-white transition-colors hover:bg-soft-primary-dark"
          >
            {doing.name} 이어서 풀기
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ResumeFirst({ state }: { state: string }) {
  const router = useRouter();
  const close = () => router.push(to());
  return (
    <DashFrame
      who="student"
      person={{ name: "김하늘", chip: { k: "학년", v: "초등 4학년" } }}
      at="/student/exams"
      unread={2}
      bellHref={to()}
    >
      <Board />
      {state === "popup" && <ResumeDialog onClose={close} />}
    </DashFrame>
  );
}
