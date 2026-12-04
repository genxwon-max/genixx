"use client";

import Link from "next/link";
import { designLinks } from "@/lib/designScreens";
import DashFrame from "../DashFrame";
import { ParentHomeTable } from "./ChildDirect";

/**
 * 보호자 홈 · 상단 바의 「학생 접속코드로 진단하기」 (실제 주소 /my) — 디자인 9(2026-12-04 요청).
 *
 * 보호자로 로그인한 채로, 상단 바 오른쪽 「등록 학생」 왼쪽의 단추를 누르면 접속코드 입력 창이
 * 뜬다. 첫 화면의 「학생 접속코드로 진단하기」와 같은 칸(코드 8자리 · 생년월일 8자리)이고, 로그아웃
 * 하지 않고 그 학생 화면을 연다. 열린 학생 화면은 design8 「보호자가 연 학생 화면」과 같다 — 위에
 * 노란 띠와 「보호자 화면으로」.
 *
 * 등록한 아이는 학생 줄의 「진단하기」(design8)로 코드 없이 들어간다. 이 단추는 **다른 보호자 ·
 * 기관에서 받은 코드**(아직 내 계정에 등록하지 않은 아이)로 진단할 때 쓴다.
 *
 * 값은 예시다.
 */

const to = designLinks("parent-code-start");

const CODE = "K7PM4XQ2";
const BIRTH = "20160312";

/** 홈페이지(mojai.kr) 머리의 「학생 접속코드로 진단하기」(components/design4/Header4.tsx)와 같은 단추 */
function CodeButton() {
  return (
    <Link
      href={to("code")}
      className="whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-[13px] font-bold text-white transition-colors hover:bg-slate-700"
    >
      학생 접속코드로 진단하기
    </Link>
  );
}

function CodeDialog({ filled, error }: { filled: boolean; error: boolean }) {
  const code = filled || error ? (error ? "K7PM4XQ9" : CODE) : "";
  const birth = filled || error ? BIRTH : "";
  const ready = code.length === 8 && birth.length === 8;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-soft-ink/40 p-5"
      role="dialog"
      aria-modal="true"
      aria-label="학생 접속코드로 진단하기"
    >
      <div className="w-full max-w-lg rounded-[16px] bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.25)] sm:p-8">
        <h2 className="text-[20px] font-bold text-soft-ink">학생 접속코드로 진단하기</h2>
        <p className="mt-2 text-[14px] leading-[1.7] text-soft-muted">
          기관이나 다른 보호자에게 받은 <b className="text-soft-ink">8자리 코드</b>와 학생의 생년월일을
          입력하세요. 로그아웃하지 않고 그 학생의 진단 화면이 열립니다.
        </p>

        <p className="mt-6 text-[14px] font-semibold text-soft-ink">접속코드</p>
        <div className="mt-2 flex items-center gap-1.5" aria-label={`접속코드 ${code || "비어 있음"}`}>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="contents">
              {i === 4 && <span className="px-0.5 text-soft-muted">–</span>}
              <span
                aria-hidden
                className={`flex h-12 w-10 items-center justify-center rounded-[10px] border text-[18px] font-bold tabular-nums text-soft-ink ${
                  error ? "border-[#e5484d]" : code[i] ? "border-soft-primary" : "border-soft-line"
                }`}
              >
                {code[i] ?? ""}
              </span>
            </span>
          ))}
        </div>

        <label className="mt-5 block">
          <span className="text-[14px] font-semibold text-soft-ink">생년월일 8자리</span>
          <input
            readOnly
            value={birth}
            placeholder="20160312"
            inputMode="numeric"
            className="mt-2 h-12 w-full rounded-[10px] border border-soft-line px-4 text-[16px] tabular-nums text-soft-ink outline-none focus:border-soft-primary"
          />
        </label>

        {error && (
          <p role="alert" className="mt-3 text-[13.5px] font-semibold text-[#c8382c]">
            일치하는 접속코드가 없습니다. 코드와 생년월일을 다시 확인해 주세요.
          </p>
        )}

        <ul className="mt-5 list-disc space-y-1 pl-5 text-[13px] leading-[1.7] text-soft-muted">
          <li>시험은 학생이 직접 풀어야 결과가 맞게 나옵니다.</li>
          <li>학생 화면 위 「보호자 화면으로」를 누르면 언제든 돌아옵니다.</li>
          <li>내가 등록한 학생은 아래 표의 「진단하기」로 코드 없이 들어갈 수 있습니다.</li>
        </ul>

        <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Link
            href={to()}
            className="inline-flex min-h-[2.875rem] items-center justify-center rounded-full border border-soft-line bg-white px-7 text-[15px] font-semibold text-soft-ink transition-colors hover:bg-slate-50"
          >
            취소
          </Link>
          {ready && !error ? (
            <Link
              href="/design8/my/student"
              className="inline-flex min-h-[2.875rem] items-center justify-center rounded-full bg-soft-primary px-7 text-[15px] font-semibold text-white transition-colors hover:bg-soft-primary-dark"
            >
              진단 시작
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex min-h-[2.875rem] cursor-not-allowed items-center justify-center rounded-full bg-soft-primary px-7 text-[15px] font-semibold text-white opacity-40"
            >
              진단 시작
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ParentCodeStart({ state }: { state: string }) {
  return (
    <DashFrame who="parent" at="/my" unread={0} bellHref={to()} topAction={<CodeButton />}>
      <div className="mx-auto w-full max-w-[64rem]">
        <ParentHomeTable />
      </div>
      {state.startsWith("code") && (
        <CodeDialog filled={state === "code/filled"} error={state === "code/error"} />
      )}
    </DashFrame>
  );
}
