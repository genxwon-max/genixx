"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { designLinks } from "@/lib/designScreens";
import { govTable, panel, td, tdStrong, th } from "@/components/exam/ui";
import DashFrame from "../DashFrame";

/**
 * 보호자 · 결과 리포트 「전문가 확인 중」에 언제 · 어떻게를 더하기 (실제 주소 /exam/result · /my) — 디자인 15(2026-12-09 사용자 요청).
 *
 * 지금은 최종 제출한 진단의 결과 칸에 「전문가 확인 중」만 적혀, 보호자는 언제 볼 수 있는지 · 어디서 보는지를 모른다.
 *   · 표 위에 「결과는 이렇게 받아요」 — 네 단계 · 보통 걸리는 날 · 나오면 문자 · 알림 · 이 화면 「결과 보기」
 *   · 결과 칸에 예정일(「12월 16일(수) 이내」)과 「자세히」 — 누르면 그 진단의 단계 창
 *   · 보호자 홈 표의 상태 칸 아래와 바로가기 「결과 리포트」 카드에도 예정일
 * 상태
 *   ""       결과 리포트 · 확인 중인 진단
 *   detail   「자세히」 창
 *   home     보호자 홈
 * 이름 · 날짜 · 걸리는 날(최종 제출 뒤 약 7일)은 예시 값이다.
 */

const to = designLinks("result-wait");

const KID = { name: "김하늘", age: 10, school: "새빛초등학교", grade: "3학년", code: "7RT4-A425" };
const DIAG = "2026 겨울 재능 진단 · 초등 3학년";
const DUE = "12월 16일(수) 이내";
const DUE_SHORT = "12.16 이내";

const stepList = [
  { k: "최종 제출", when: "12.09", s: "done" },
  { k: "채점", when: "12.11", s: "done" },
  { k: "전문가 확인", when: "지금", s: "now" },
  { k: "결과 발행", when: DUE_SHORT, s: "wait" },
] as const;

function Steps() {
  return (
    <ol className="grid grid-cols-4">
      {stepList.map((st, i) => (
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
          <span
            className={`text-[12px] tabular-nums ${st.s === "now" ? "font-semibold text-soft-primary" : "text-soft-muted"}`}
          >
            {st.when}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** 표 위 안내 — 결과는 이렇게 받아요 */
function HowTo() {
  const items = [
    { n: "1", k: "언제", v: "최종 제출 뒤 보통 7일 안에 나옵니다. 전문가가 한 명씩 확인합니다." },
    { n: "2", k: "알림", v: "나오면 보호자 휴대폰으로 문자와 알림을 보냅니다." },
    { n: "3", k: "보는 곳", v: "이 화면 「결과」 칸의 「결과 보기」를 누릅니다." },
  ];
  return (
    <section className={`${panel} mt-6 p-5 sm:p-6`}>
      <h2 className="text-[15px] font-bold text-soft-ink">결과는 이렇게 받아요</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {items.map((it) => (
          <li key={it.n} className="flex gap-2.5 rounded-[10px] bg-slate-50 px-3.5 py-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-soft-primary text-[12px] font-bold text-white">
              {it.n}
            </span>
            <span className="text-[13.5px] leading-snug text-soft-ink">
              <b className="block">{it.k}</b>
              <span className="text-soft-muted">{it.v}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Results() {
  return (
    <>
      <header className="border-b border-soft-line pb-5">
        <h1 className="text-[24px] font-bold tracking-tight text-soft-ink md:text-[28px]">
          결과 리포트
        </h1>
        <p className="mt-2 text-[13px] text-soft-muted">
          아이의 진단 결과가 어디까지 왔는지 봅니다.
        </p>
      </header>

      <HowTo />

      <div className={`mt-4 overflow-x-auto ${panel}`}>
        <table className={`${govTable} min-w-[760px]`}>
          <caption className="sr-only">응시한 진단과 결과 발행 상태</caption>
          <thead>
            <tr>
              {["번호", "학생", "진단", "접수일", "진행", "결과"].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={`${td} tabular-nums`}>1</td>
              <td className={tdStrong}>{KID.name}</td>
              <td className={`${td} text-left text-soft-ink`}>{DIAG}</td>
              <td className={`${td} tabular-nums`}>2026.12.01</td>
              <td className={td}>
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  최종제출
                </span>
              </td>
              <td className={td}>
                <span className="block text-soft-ink">전문가 확인 중</span>
                <span className="mt-0.5 block text-[13px] font-semibold text-soft-primary">
                  {DUE} 나옴
                </span>
                <Link
                  href={to("detail")}
                  className="mt-1 inline-block text-[12.5px] text-soft-muted underline"
                >
                  자세히
                </Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

function Detail({ onClose }: { onClose: () => void }) {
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
      aria-labelledby="wait-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-soft-ink/40 p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[30rem] rounded-[20px] bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
        <p className="text-[13px] text-soft-muted">
          {KID.name} · {DIAG}
        </p>
        <h2 id="wait-title" className="mt-1 text-[20px] font-bold text-soft-ink">
          결과는 <span className="text-soft-primary">{DUE}</span> 나옵니다
        </h2>
        <p className="mt-1 text-[13.5px] text-soft-muted">
          지금은 전문가가 답을 하나씩 확인하고 있습니다.
        </p>

        <div className="mt-6">
          <Steps />
        </div>

        <ul className="mt-6 grid gap-2 rounded-[12px] bg-slate-50 px-4 py-3.5 text-[14px] text-soft-ink">
          <li className="flex gap-2">
            <span aria-hidden>🔔</span>나오면 보호자 휴대폰으로 문자와 알림을 보냅니다.
          </li>
          <li className="flex gap-2">
            <span aria-hidden>📄</span>이 화면 「결과 보기」나 문자 속 링크로 봅니다.
          </li>
          <li className="flex gap-2">
            <span aria-hidden>⏰</span>날짜가 늦어지면 문자로 다시 알려 드립니다.
          </li>
        </ul>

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

/** 보호자 홈 — 상태 칸 아래 예정일 · 바로가기 카드에도 */
function Home() {
  const listTh =
    "border-b border-soft-line bg-slate-50 px-3 py-3 text-[13px] font-semibold text-soft-muted";
  const listTd = "border-b border-slate-100 px-3 py-4 text-center text-[13.5px] text-soft-muted";
  return (
    <>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-soft-line pb-6">
        <h1 className="text-[26px] font-bold tracking-tight text-soft-ink sm:text-[30px]">
          김지은님, 안녕하세요
        </h1>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex h-11 items-center rounded-full border border-soft-primary bg-white px-5 text-[14px] font-semibold text-soft-primary">
            ＋ 학생 개별 등록
          </span>
          <span className="inline-flex h-11 items-center rounded-full bg-soft-primary px-5 text-[14px] font-semibold text-white">
            ＋ 학생 일괄 등록
          </span>
        </div>
      </header>

      <h2 className="mb-3 border-l-[3px] border-soft-primary pl-2.5 text-[17px] font-bold text-soft-ink">
        등록 학생 1명
      </h2>
      <div className={`${panel} overflow-x-auto`}>
        <table className="w-full min-w-[860px] border-collapse">
          <thead>
            <tr>
              {[
                "이름",
                "학교 · 학년",
                "접속코드",
                "언어·기호",
                "수리·논리",
                "자연·생태",
                "설문",
                "상태",
                "진단",
                "관리",
              ].map((h) => (
                <th key={h} className={listTh}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={`${listTd} text-left`}>
                <b className="text-soft-ink">{KID.name}</b>
                <span className="block text-[12px]">만 {KID.age}세</span>
              </td>
              <td className={`${listTd} text-left`}>
                {KID.school}
                <span className="block text-[12px]">{KID.grade}</span>
              </td>
              <td className={`${listTd} font-semibold tracking-[0.06em] text-soft-ink`}>
                {KID.code}
              </td>
              {[0, 1, 2].map((i) => (
                <td key={i} className={listTd}>
                  완료
                </td>
              ))}
              <td className={`${listTd} font-semibold text-emerald-700`}>2/2</td>
              <td className={listTd}>
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  최종제출
                </span>
                <span className="mt-0.5 block text-[12.5px] font-semibold text-soft-primary">
                  결과 {DUE_SHORT}
                </span>
              </td>
              <td className={listTd}>
                <span className="inline-flex rounded-full bg-soft-primary px-3.5 py-1.5 text-[13px] font-semibold text-white">
                  진단하기
                </span>
              </td>
              <td className={listTd}>
                <span className="font-semibold text-soft-primary">상세</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-8 border-l-[3px] border-soft-primary pl-2.5 text-[17px] font-bold text-soft-ink">
        바로가기
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href={to()}
          className={`${panel} block p-5 transition-colors hover:border-soft-primary`}
        >
          <p className="text-[15px] font-bold text-soft-ink">결과 리포트</p>
          <p className="mt-1 text-[13px] text-soft-muted">발행 상태와 열람</p>
          <p className="mt-3 rounded-[8px] bg-soft-primary/10 px-3 py-2 text-[13px] text-soft-ink">
            <b>{KID.name}</b> · 전문가 확인 중 · <b className="text-soft-primary">{DUE} 나옴</b>
          </p>
        </Link>
        <div className={`${panel} p-5`}>
          <p className="text-[15px] font-bold text-soft-ink">자주 묻는 질문</p>
          <p className="mt-1 text-[13px] text-soft-muted">응시 · 결과 · 개인정보</p>
        </div>
      </div>
    </>
  );
}

export default function ResultWait({ state }: { state: string }) {
  const router = useRouter();
  const home = state === "home";
  return (
    <DashFrame who="parent" at={home ? "/my" : "/exam/result"} unread={3} bellHref={to()}>
      <div className="mx-auto w-full max-w-[64rem]">{home ? <Home /> : <Results />}</div>
      {state === "detail" && <Detail onClose={() => router.push(to())} />}
    </DashFrame>
  );
}
