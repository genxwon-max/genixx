"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { btnGhost, btnPrimary, input } from "@/components/exam/ui";
import StudentExamBoard from "./StudentExamBoard";

/**
 * 최종 제출 · 학부모 설문 보내기(실제 주소 /student/exams/[회차]/[학년]) — 디자인 11(2026-12-07 요청).
 *
 * 과목을 다 내고 최종 제출할 때 학부모 설문 링크를 보내는 칸이다.
 * 파일럿까지는 휴대폰 인증을 쓰지 않는다 —
 *   이메일      맨 위에 새로 둔다. 링크는 이메일로 간다
 *   휴대폰 번호  그 아래에 그대로 두되 「인증」은 눌리지 않는다(회색 · 「파일럿 뒤 사용」)
 * 상태
 *   ""      빈 칸
 *   filled  이메일을 적은 뒤 — 「이메일로 보내기」가 눌린다
 *   sent    보낸 뒤 — 「보냄」 줄과 다시 보내기
 */

const GUARDIAN_PHONE = "010-2345-6789";
const SAMPLE_EMAIL = "seojun.mom@example.com";

const okEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function FinalSurveyEmail({ state }: { state: string }) {
  return (
    <>
      <StudentExamBoard state="2026-4/e4/submitted" />
      <Dialog key={state} state={state} />
    </>
  );
}

function Dialog({ state }: { state: string }) {
  const [email, setEmail] = useState(state === "" ? "" : SAMPLE_EMAIL);
  const [sent, setSent] = useState(state === "sent");
  const ok = okEmail(email);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="final-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-soft-ink/40 p-5"
    >
      <div className="w-full max-w-lg rounded-[2px] border border-soft-line bg-white">
        <div className="border-b border-soft-line px-7 py-5">
          <h2 id="final-title" className="text-[19px] font-bold text-soft-ink">
            지금 제출하고 결과를 받을까요?
          </h2>
        </div>

        <div className="px-7 py-6">
          <p className="text-[14px] font-bold text-soft-ink">
            학부모 설문 {sent ? <span className="text-emerald-700">링크 보냄</span> : <span className="text-rose-600">미제출</span>}
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-soft-muted">
            학부모님께 설문 링크를 보내 주세요. 받은 분은 로그인 없이 바로 작성합니다.
          </p>

          {/* 이메일 — 파일럿 동안 설문 링크는 이메일로 보낸다 */}
          <label htmlFor="guardian-email" className="mt-5 block text-[13px] font-bold text-soft-ink">
            학부모 이메일
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="guardian-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSent(false);
              }}
              placeholder="example@email.com"
              className={`flex-1 ${input}`}
            />
            <button
              type="button"
              disabled={!ok}
              onClick={() => setSent(true)}
              className={`shrink-0 ${btnPrimary} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {sent ? "다시 보내기" : "이메일로 보내기"}
            </button>
          </div>
          {email && !ok && <p className="mt-1.5 text-[12px] text-rose-600">이메일 주소를 정확히 입력해 주세요.</p>}
          {sent && (
            <p className="mt-2 rounded border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] text-emerald-800">
              <b>{email}</b>로 설문 링크를 보냈습니다. 메일이 안 보이면 스팸함도 확인해 주세요.
            </p>
          )}

          {/* 휴대폰 — 칸은 남기고 인증은 끈다(파일럿 뒤에 연다) */}
          <div className="mt-5 flex items-center gap-2">
            <label htmlFor="guardian-phone" className="text-[13px] font-bold text-soft-muted">
              휴대폰 번호
            </label>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
              파일럿 뒤 사용
            </span>
          </div>
          <div className="mt-2 flex gap-2">
            <input
              id="guardian-phone"
              type="tel"
              disabled
              value={GUARDIAN_PHONE}
              readOnly
              className={`flex-1 cursor-not-allowed tabular-nums ${input} bg-slate-100! text-slate-400!`}
            />
            <button
              type="button"
              disabled
              className="shrink-0 cursor-not-allowed rounded-[var(--ui-r-pill)] border border-slate-200 bg-slate-100 px-5 text-[14px] font-semibold text-slate-400"
            >
              인증
            </button>
          </div>
          <p className="mt-1.5 text-[12px] text-soft-muted">
            휴대폰 인증은 파일럿 기간에는 쓰지 않습니다. 지금은 이메일로 보내 주세요.
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-soft-line px-7 py-5">
          <button type="button" className={btnGhost}>
            취소
          </button>
          <button type="button" className={btnPrimary}>
            제출하고 결과 보기
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
