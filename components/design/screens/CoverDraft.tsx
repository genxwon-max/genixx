"use client";

import { useState } from "react";
import { subjects, type SubjectId } from "@/lib/exam";
import ExamWatermark, { watermarkOf } from "@/components/exam/ExamWatermark";
import { btnPrimary } from "@/components/exam/ui";
import { ArrowRight } from "@/components/Icons";
import ExamFrame from "../ExamFrame";
import { NAME, SEASON } from "./ExamSessions";
import { flowStudent } from "./studentFlow";

/**
 * 문항지 표지 다듬기 (2026-12-04 요청) — /design9/exam/session/cover. 디자인 검사를 받아 design9에 올렸다.
 * 실제 표지(ExamSession의 StartCover · ExamCover)에는 아직 옮기지 않았다.
 *
 * 지금 표지(/design2/exam/session/cover)에서 바뀐 것
 *   교시 딱지      「제2교시」 → 「수학 영역」(무료 진단은 「국어 · 수학 · 과학 영역」)
 *   회차 줄        「2026학년도 4분기 모두의재능 진단 수학 문항지」 → 진단평가 이름 그대로
 *   검사 이름      TalentMe → 모두의재능
 *   인적사항      학년 · 이름 · ID · 응시 과목 → 성명 · 수험번호 둘(수능 답안지 꼴). 수험번호는 접속코드를
 *                  한 칸에 한 글자씩
 *   맨 아래        「※ 시작하기 전에는 이 면을 넘기지 마시오.」를 걷고, 왼쪽에 확인란 · 오른쪽에
 *                  「진단 시작」. 확인란에 표시해야 단추가 켜진다
 *   종이 바깥      「답을 고르지 않아도 …」 · 「중간에 나가면 …」 두 줄을 걷었다
 *   스크롤         없다 — 표지가 화면 한 장에 들어온다
 */
export default function CoverDraft({ subject }: { subject: SubjectId | null }) {
  const [checked, setChecked] = useState(false);
  const area = subject
    ? subjects.find((x) => x.id === subject)!.short
    : subjects.map((x) => x.short).join(" · ");

  /* 인적사항은 수능 답안지 꼴로 성명 · 수험번호 둘만 — 학년 · 응시 과목 칸은 걷었다(2026-12-04 요청).
     수험번호는 접속코드를 한 칸에 한 글자씩, 가운데 「–」로 나눠 적는다 */
  const [codeHead, codeTail] = flowStudent.code.split("-");

  return (
    <ExamFrame name={NAME} subject={subject ? area : null} closable>
      {/* 종이 — 바깥 상자는 화면에 맞춰 늘고, 안의 내용은 폭을 정해 가운데에 둔다.
          테두리는 두 줄: 바깥 굵은 줄(2px) · 안쪽 가는 줄(1px) */}
      <div className="flex h-full p-4 md:p-6">
        <div className="relative isolate flex w-full border-2 border-exam-text bg-white p-1.5 shadow-sm">
          <div className="relative isolate flex w-full items-center justify-center overflow-hidden border border-exam-text/70 px-7 py-9 md:px-14 md:py-11">
            <ExamWatermark text={watermarkOf(SEASON)} tone="cover" />

            <div className="relative w-full max-w-[790px] font-myeongjo">
              <p className="inline-flex items-center rounded-full border-2 border-exam-text px-6 py-1.5 text-[19px] font-bold tracking-[0.2em] text-exam-text md:text-[22px]">
                {area} 영역
              </p>

              <p className="mt-9 border-b border-exam-text/25 pb-3 text-center text-[15px] text-exam-text md:text-[17px]">
                <span className="text-exam-text/60">(진단평가명)</span> {NAME}
              </p>

              <h1 className="mt-5 text-center text-[40px] font-bold tracking-[0.22em] text-exam-text md:text-[56px]">
                모두의재능
              </h1>

              {/* 인적사항 — 성명 칸이 늘어나 좌우를 채우고, 수험번호는 한 글자 한 칸 */}
              <div className="mt-8 flex flex-wrap gap-4 sm:flex-nowrap sm:gap-6">
                <div className="flex min-w-0 flex-1 border border-exam-text/70">
                  <span className={labelCell}>성명</span>
                  <span className="flex h-12 min-w-[8rem] flex-1 items-center justify-center whitespace-nowrap border-l border-exam-text/70 px-4 text-[17px] text-exam-text md:h-14 md:text-[18px]">
                    {flowStudent.name}
                  </span>
                </div>
                <div
                  className="flex shrink-0 border border-exam-text/70"
                  aria-label={`수험번호 ${flowStudent.code}`}
                >
                  <span className={labelCell}>수험번호</span>
                  {[...codeHead, "–", ...codeTail].map((ch, i) => (
                    <span
                      key={i}
                      aria-hidden
                      className={`flex h-12 w-9 items-center justify-center border-l text-[17px] tabular-nums text-exam-text md:h-14 md:w-10 md:text-[18px] ${
                        i === 0 ? "border-exam-text/70" : "border-exam-text/25"
                      }`}
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>

              {/* 왼쪽 확인란 · 오른쪽 시작 단추 */}
              <div className="mt-10 flex flex-col gap-4 border-t border-exam-text/25 pt-6 sm:flex-row sm:items-center sm:justify-between md:mt-12">
                <label className="flex max-w-[36rem] cursor-pointer items-start gap-3 text-[13.5px] leading-[1.7] text-exam-text">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setChecked(e.target.checked)}
                    className="mt-1 h-[18px] w-[18px] shrink-0 accent-[var(--color-soft-primary)]"
                  />
                  <span>이 면의 인적사항이 맞는지 확인했습니다.</span>
                </label>
                <button
                  type="button"
                  disabled={!checked}
                  className={`${btnPrimary} shrink-0 px-7 py-3.5 text-[15px] disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  진단 시작
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ExamFrame>
  );
}

const labelCell =
  "flex h-12 shrink-0 items-center justify-center whitespace-nowrap bg-slate-100 px-4 text-[14.5px] font-medium text-exam-text md:h-14 md:px-5 md:text-[15.5px]";

/** design9 목록의 상태 — "" 수학 · korean · science · free */
export function CoverDesign({ state }: { state: string }) {
  const subject: SubjectId | null =
    state === "free" ? null : state === "korean" || state === "science" ? state : "math";
  return <CoverDraft key={state} subject={subject} />;
}
