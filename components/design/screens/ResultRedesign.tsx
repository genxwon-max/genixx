"use client";

import Link from "next/link";
import { editions } from "@/lib/diagReport";
import { axes, decideType, type AxisId, type AxisScore } from "@/lib/result";
import SectionTitle from "@/components/exam/SectionTitle";
import { btnGhost, btnPrimary, eyebrow, panel } from "@/components/exam/ui";
import DashFrame from "../DashFrame";

/**
 * 진단 결과지 다듬기 (실제 주소 /student/results/[회차]/[학년]) — 디자인 초안(2026-12-02).
 *
 * 실제 결과지(components/exam/ResultView.tsx)와 담는 것은 같고 차례와 모양만 바꿨다.
 *
 *   ① 보고서가 주인공 — 요약본 · 정밀본 두 판을 머리 바로 아래에 크게 세운다(사용자 요청). 그 아래
 *      「미리보기」 한 판에 유형과 과목 점수를 모았다.
 *   ② 과목 점수는 표 대신 숫자 칸 셋 — 발행된 결과지에 「제출 (전문가 검토 예정)」이 세 줄 되풀이되던
 *      서술형 칸은 뺐다.
 *   ③ 미리보기에는 유형과 과목 점수만 — 8재능 프로파일 · 앞으로의 방향 · 전문가 진단은 보고서에 맡긴다(사용자 요청).
 *   ⑤ 저장 단추(PDF · 이미지)는 두지 않는다 — 저장은 보고서 창에서 한다.
 *   ⑥ 노란 경고 상자는 유형 아래 작은 글로.
 *
 * 값은 예시다 — 초3 · 2026 7회차.
 */

const marks: Partial<Record<AxisId, number>> = { language: 78, logic: 71, nature: 64 };
const scores: AxisScore[] = axes.map((axis) => ({
  axis,
  score: marks[axis.id] ?? null,
  measured: axis.id in marks,
}));
const type = decideType(scores)!;

const papers = [
  { name: "국어", axis: "언어", correct: "6 / 8", score: 78 },
  { name: "수학", axis: "수리·논리", correct: "12 / 17", score: 71 },
  { name: "과학", axis: "자연·탐구", correct: "10 / 17", score: 64 },
];


export default function ResultRedesign() {
  return (
    <DashFrame
      who="student"
      person={{ name: "이서준", chip: { k: "학년", v: "초등 3학년" } }}
      at="/student/results"
      unread={0}
      bellHref="#"
    >
      <div className="mx-auto w-full max-w-[62rem]">
        {/* 머리 — 제목 한 줄, 정보 한 줄 */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              href="/student/results"
              className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-soft-muted hover:text-soft-ink"
            >
              ← 진단 결과
            </Link>
            <h1 className="text-[26px] font-bold tracking-tight text-soft-ink md:text-[30px]">
              이서준 학생 진단 결과
            </h1>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-soft-muted">
              <span>2026 7회차 · 초3 진단</span>
              <span aria-hidden>·</span>
              <span>발행 2026. 11. 28.</span>
            </p>
          </div>
        </header>

        {/* 진단 보고서가 이 화면의 주인공 — 머리 바로 아래에 크게 */}
        <section className="mt-6">
          <SectionTitle note="A4 보고서가 새 창에서 열립니다. 그 창에서 인쇄하거나 PDF로 저장할 수 있습니다.">
            진단 보고서
          </SectionTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                label: editions.summary.label,
                price: editions.summary.price,
                pages: "2면",
                desc: "종합 유형 · 과목별 위치 · 여섯 가지 사고 능력 · 강점 셋",
                cta: "요약본 열기",
                main: false,
              },
              {
                label: editions.full.label,
                price: `${editions.full.price} → 파일럿 무료`,
                pages: "10면",
                desc: "영역별 근거 · 대표 문항 답안 리뷰 · 학습 성향 · 성장 지도 · 3개월 로드맵 · 전문가 총평",
                cta: "정밀본 받기",
                main: true,
              },
            ].map((c) => (
              <div
                key={c.label}
                className={`flex flex-col rounded-[var(--ui-r-card)] border p-7 ${
                  c.main
                    ? "border-soft-primary bg-soft-primary-soft"
                    : "border-soft-line bg-white"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* A4 한 장 모양 — 보고서라는 것이 먼저 읽히게 */}
                  <span
                    aria-hidden
                    className={`flex h-[4.5rem] w-[3.25rem] shrink-0 flex-col gap-1.5 rounded-[6px] border bg-white p-2 shadow-sm ${
                      c.main ? "border-soft-primary/40" : "border-soft-line"
                    }`}
                  >
                    <span className="h-1.5 w-3/4 rounded-full bg-soft-primary/60" />
                    <span className="h-1 w-full rounded-full bg-slate-200" />
                    <span className="h-1 w-full rounded-full bg-slate-200" />
                    <span className="h-1 w-2/3 rounded-full bg-slate-200" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-[20px] font-bold text-soft-ink">
                      {c.label}
                      <span className="text-[13px] font-semibold text-soft-muted">A4 {c.pages}</span>
                    </p>
                    <p className="mt-1 text-[13px] font-bold text-soft-primary-dark">{c.price}</p>
                  </div>
                </div>
                <p className="mt-4 flex-1 text-[13.5px] leading-relaxed text-soft-muted">{c.desc}</p>
                <button
                  type="button"
                  className={`mt-5 w-full ${c.main ? btnPrimary : btnGhost}`}
                >
                  {c.cta}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 미리보기 — 유형과 과목 점수 */}
        <div className="mt-9">
          <SectionTitle>미리보기</SectionTitle>
        </div>
        <section className={`overflow-hidden ${panel}`}>
          <div className="grid gap-6 p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:p-8">
            <div>
              <p className={eyebrow}>재능 유형</p>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="text-[44px] font-bold leading-none tracking-tight text-soft-primary-dark">
                  {type.code}
                </p>
                <p className="text-[22px] font-bold text-soft-ink">{type.name}</p>
              </div>
              <p className="mt-2 text-[14px] text-soft-muted">{type.tagline}</p>
              <p className="mt-4 text-[15px] leading-[1.85] text-soft-ink">{type.summary}</p>
              <p className="mt-4 text-[12px] leading-relaxed text-soft-muted">
                유형은 아이를 정하는 이름이 아니라 이번 진단에서 보인 모습의 요약입니다. 다음
                진단에서 바뀔 수 있습니다.
              </p>
            </div>

            {/* ② 과목 점수 — 숫자 칸 셋 */}
            <div className="grid content-start gap-3">
              <p className={eyebrow}>과목별 점수</p>
              {papers.map((p) => (
                <div key={p.name} className="rounded-[12px] border border-soft-line px-5 py-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[15px] font-bold text-soft-ink">
                      {p.name}
                      <span className="ml-2 text-[12px] font-medium text-soft-muted">{p.axis}</span>
                    </p>
                    <p className="text-[24px] font-bold leading-none tabular-nums text-soft-ink">
                      {p.score}
                      <span className="ml-0.5 text-[13px] font-medium text-soft-muted">점</span>
                    </p>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-soft-primary"
                      style={{ width: `${p.score}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[12px] tabular-nums text-soft-muted">
                    객관식 {p.correct} 정답 · 서술형 포함 환산
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-10 border-t border-soft-line pt-6">
          <Link href="/student/results" className={btnGhost}>
            진단 결과 목록으로
          </Link>
        </div>
      </div>
    </DashFrame>
  );
}
