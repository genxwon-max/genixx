"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { designLinks } from "@/lib/designScreens";
import { formatCode } from "@/lib/roster";
import { card, listTd, listTh } from "@/components/account/ui";
import DashFrame from "../DashFrame";

/**
 * 보호자 홈 · 「학생으로 진단할까요?」 창 다듬기 (실제 주소 /my) — 디자인 15(2026-12-09 사용자 요청).
 *
 * 지금 창은 본문이 가운데 정렬이라 점(•)이 왼쪽 끝에 따로 떨어지고, 줄마다 글 시작이 달라 읽기 어렵다.
 * 고친 창은
 *   · 제목 · 한 줄 안내만 가운데, 지킬 것 세 줄은 회색 상자 안에 왼쪽 정렬 + 체크 표시
 *   · 문장을 짧게(「접속코드와 생년월일을 적지 않고」 → 「코드를 적지 않고」)
 *   · 두 단추를 같은 너비로 나란히 — 무엇을 누를지 한눈에
 * 상태
 *   ""        보호자 홈 · 「진단하기」
 *   before    지금 창(고치기 전)
 *   confirm   고친 창
 * 학생 · 코드 값은 예시다.
 */

const to = designLinks("child-direct-dialog");

const kid = {
  name: "김하늘",
  age: 10,
  school: "새빛초등학교",
  grade: "4학년",
  code: "K7PM4XQ2",
};

const pill =
  "inline-flex items-center justify-center rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors";

function Home() {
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

      <div className="mb-3 flex items-center justify-between">
        <h2 className="border-l-[3px] border-soft-primary pl-2.5 text-[17px] font-bold text-soft-ink">
          등록 학생 1명
        </h2>
        <span className="inline-flex h-9 items-center rounded-full border border-soft-line bg-white px-4 text-[13px] text-soft-muted">
          문자로 코드 보내기
        </span>
      </div>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[860px] border-collapse">
          <caption className="sr-only">등록한 학생과 분야별 진행 상황</caption>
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
                <span className="text-[14px] font-black text-soft-ink">{kid.name}</span>
                <span className="mt-0.5 block text-[12px]">만 {kid.age}세</span>
              </td>
              <td className={`${listTd} text-left`}>
                {kid.school}
                <span className="block text-[12px]">{kid.grade}</span>
              </td>
              <td
                className={`${listTd} font-semibold tracking-[0.06em] tabular-nums text-soft-ink`}
              >
                {formatCode(kid.code)}
              </td>
              {[0, 1, 2].map((i) => (
                <td key={i} className={`${listTd} text-slate-400`}>
                  —
                </td>
              ))}
              <td className={`${listTd} tabular-nums`}>0/2</td>
              <td className={`${listTd} font-semibold text-slate-500`}>미응시</td>
              <td className={listTd}>
                <Link
                  href={to("confirm")}
                  className={`${pill} bg-soft-primary text-white hover:bg-soft-primary-dark`}
                >
                  진단하기
                </Link>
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
      <div className={`${card} p-5`}>
        <p className="text-[15px] font-bold text-soft-ink">결과 리포트</p>
        <p className="mt-1 text-[13px] text-soft-muted">발행 상태와 열람</p>
      </div>
    </>
  );
}

/** 창 껍데기 — 바깥을 누르거나 Esc를 누르면 닫힌다. 처음 초점은 「취소」 */
function Modal({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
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
      aria-label={label}
      className="fixed inset-0 z-50 flex items-center justify-center bg-soft-ink/40 p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

/** 지금 창 — 본문 가운데 정렬 · 점이 따로 논다(실제 화면 그대로) */
function Before({ onCancel, onOk }: { onCancel: () => void; onOk: () => void }) {
  return (
    <Modal label="고치기 전" onClose={onCancel}>
      <div className="w-full max-w-[26rem] rounded-[16px] bg-white p-7 text-center shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
        <h2 className="text-[18px] font-bold text-soft-ink">{kid.name} 학생으로 진단할까요?</h2>
        <p className="mt-2.5 text-[13px] leading-relaxed text-soft-muted">
          접속코드와 생년월일을 적지 않고 <b className="text-soft-ink">{kid.name}</b> 학생 화면이 이
          창에서 열립니다.
        </p>
        <ul className="mt-2 list-disc text-[13px] leading-relaxed text-soft-ink">
          <li>시험은 아이가 직접 풀어야 결과가 맞게 나옵니다.</li>
          <li>학생 화면 위 「보호자 화면으로」를 누르면 언제든 돌아옵니다.</li>
          <li>학생 화면에서는 결과와 개인정보를 볼 수 없습니다.</li>
        </ul>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[2.875rem] items-center rounded-full border border-soft-line bg-white px-7 text-[15px] font-semibold text-soft-ink"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onOk}
            className="inline-flex min-h-[2.875rem] items-center rounded-full bg-soft-primary px-7 text-[15px] font-semibold text-white"
          >
            학생 화면 열기
          </button>
        </div>
      </div>
    </Modal>
  );
}

const rules = [
  "시험은 아이가 직접 풀어 주세요.",
  "위쪽 「보호자 화면으로」를 누르면 돌아옵니다.",
  "학생 화면에는 결과 · 개인정보가 안 보입니다.",
];

/** 고친 창 — 제목 · 안내는 가운데, 지킬 것은 상자 안 왼쪽 정렬 */
function Fixed({ onCancel, onOk }: { onCancel: () => void; onOk: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => cancelRef.current?.focus(), []);
  return (
    <Modal label={`${kid.name} 학생으로 진단할까요?`} onClose={onCancel}>
      <div className="w-full max-w-[25rem] rounded-[20px] bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
        <div className="text-center">
          <span
            aria-hidden
            className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-soft-primary/10 text-[22px]"
          >
            ✏️
          </span>
          <h2 className="text-[19px] font-bold text-soft-ink">
            <span className="text-soft-primary">{kid.name}</span> 학생으로 진단할까요?
          </h2>
          <p className="mt-1.5 text-[14px] text-soft-muted">
            코드를 적지 않고 학생 화면이 바로 열립니다.
          </p>
        </div>

        <ul className="mt-5 grid gap-2.5 rounded-[12px] bg-slate-50 px-4 py-3.5">
          {rules.map((r) => (
            <li key={r} className="flex items-start gap-2 text-[14px] leading-snug text-soft-ink">
              <span
                aria-hidden
                className="mt-[3px] flex size-4 shrink-0 items-center justify-center rounded-full bg-soft-primary text-[10px] font-bold text-white"
              >
                ✓
              </span>
              {r}
            </li>
          ))}
        </ul>

        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-[3rem] rounded-full border border-soft-line bg-white text-[15px] font-semibold text-soft-ink transition-colors hover:bg-slate-50"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onOk}
            className="min-h-[3rem] rounded-full bg-soft-primary text-[15px] font-semibold text-white transition-colors hover:bg-soft-primary-dark"
          >
            학생 화면 열기
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function ChildDirectDialog({ state }: { state: string }) {
  const router = useRouter();
  const close = () => router.push(to());
  const open = () => router.push("/design8/my/student");
  return (
    <DashFrame who="parent" at="/my" unread={3} bellHref={to()}>
      <div className="mx-auto w-full max-w-[64rem]">
        <Home />
      </div>
      {state === "before" && <Before onCancel={close} onOk={open} />}
      {state === "confirm" && <Fixed onCancel={close} onOk={open} />}
    </DashFrame>
  );
}
