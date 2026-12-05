"use client";

import Link from "next/link";
import { designLinks } from "@/lib/designScreens";
import ExamFrame from "../ExamFrame";
import { MATCH_REMAIN, NAME, Sheet, matchMeta, slotAt, slotBefore, slotOrder, slotScreens } from "./ExamSessions";

/**
 * CBT · 부정행위 감지 팝업(실제 주소 /exam/session/paid) — 디자인 10(2026-12-05 요청).
 *
 * 응시 화면 보호가 행동을 감지할 때마다 학생 화면에 창을 띄워 무엇이 감지되었는지와 누적 점수를
 * 「2/20」처럼 보여 준다. 기준 점수(예: 20점)에 이르면 응시를 정지하고 더 이상 풀 수 없다고 알린다.
 *   감지         감지한 행동 · 더해진 점수 · 누적 점수 막대 · 지금까지 감지한 것 · 「확인하고 계속 풀기」
 *   기준 가까이   막대가 주황으로 바뀌고 「N점 더 쌓이면 응시가 정지됩니다」
 *   정지         20/20 · 「더 이상 응시할 수 없습니다」 · 운영자에게 알렸다는 안내 · 「내 진단으로」
 *
 * 감지 행동과 점수는 예시다.
 */

const to = designLinks("cbt-guard");
const LIMIT = 20;

type Hit = { at: string; what: string; plus: number };

const states: Record<string, { hits: Hit[] }> = {
  "": { hits: [{ at: "14:32", what: "다른 창 열기", plus: 2 }] },
  high: {
    hits: [
      { at: "14:32", what: "다른 창 열기", plus: 2 },
      { at: "14:38", what: "전체 화면 나가기", plus: 2 },
      { at: "14:41", what: "화면 캡처 시도", plus: 5 },
      { at: "14:44", what: "다른 창 열기", plus: 2 },
      { at: "14:47", what: "화면 캡처 시도", plus: 5 },
    ],
  },
  stopped: {
    hits: [
      { at: "14:32", what: "다른 창 열기", plus: 2 },
      { at: "14:38", what: "전체 화면 나가기", plus: 2 },
      { at: "14:41", what: "화면 캡처 시도", plus: 5 },
      { at: "14:44", what: "다른 창 열기", plus: 2 },
      { at: "14:47", what: "화면 캡처 시도", plus: 5 },
      { at: "14:52", what: "다른 창 열기", plus: 2 },
      { at: "14:55", what: "전체 화면 나가기", plus: 2 },
    ],
  },
};

function GuardDialog({ hits }: { hits: Hit[] }) {
  const total = Math.min(LIMIT, hits.reduce((n, h) => n + h.plus, 0));
  const last = hits[hits.length - 1];
  const stopped = total >= LIMIT;
  const near = !stopped && total >= LIMIT * 0.6;
  const tone = stopped ? "bg-rose-600" : near ? "bg-amber-500" : "bg-exam-text";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-5" role="alertdialog" aria-modal="true">
      <div className="w-full max-w-[30rem] rounded-[4px] border border-exam-line bg-white p-7 font-sans shadow-[0_20px_60px_rgba(15,23,42,0.3)]">
        <p className={`text-[12px] font-bold ${stopped ? "text-rose-600" : near ? "text-amber-600" : "text-exam-muted"}`}>
          {stopped ? "응시 정지" : "부정행위 감지"}
        </p>
        <h2 className="mt-1.5 text-[19px] font-bold text-exam-text">
          {stopped ? "더 이상 응시할 수 없습니다" : `「${last.what}」가 감지되었습니다`}
        </h2>

        {/* 누적 점수 — 「2/20」 */}
        <div className="mt-5 rounded-[3px] border border-exam-line bg-exam-panel px-4 py-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-semibold text-exam-text">감지 점수</span>
            <span className="tabular-nums">
              <b className={`text-[22px] ${stopped ? "text-rose-600" : near ? "text-amber-600" : "text-exam-text"}`}>{total}</b>
              <span className="text-[15px] text-exam-muted"> / {LIMIT}</span>
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-exam-raised" aria-hidden>
            <div className={`h-full rounded-full ${tone}`} style={{ width: `${(total / LIMIT) * 100}%` }} />
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-exam-muted">
            {stopped
              ? `감지 점수가 ${LIMIT}점에 도달해 응시가 정지되었습니다.`
              : near
                ? `${LIMIT - total}점 더 쌓이면 응시가 정지됩니다.`
                : `이번에 ${last.plus}점이 더해졌습니다. ${LIMIT}점이 되면 더 이상 응시할 수 없습니다.`}
          </p>
        </div>

        {/* 지금까지 감지한 것 */}
        <p className="mt-5 text-[12.5px] font-semibold text-exam-text">감지 기록</p>
        <ul className="mt-1.5 divide-y divide-exam-line border-y border-exam-line">
          {hits
            .slice()
            .reverse()
            .slice(0, 4)
            .map((h, i) => (
              <li key={i} className="flex items-center gap-3 py-2 text-[12.5px]">
                <span className="tabular-nums text-exam-muted">{h.at}</span>
                <span className="text-exam-text">{h.what}</span>
                <span className="ml-auto tabular-nums font-semibold text-exam-text">+{h.plus}</span>
              </li>
            ))}
        </ul>
        {hits.length > 4 && <p className="mt-1.5 text-[12px] text-exam-muted">이전 기록 {hits.length - 4}건 더</p>}

        <p className="mt-4 text-[12.5px] leading-relaxed text-exam-muted">
          {stopped
            ? "푼 답은 저장되어 있습니다. 운영자에게 정지 사실이 전달되었습니다. 잘못 감지되었다면 운영자에게 문의해 주세요."
            : "시험 중에는 다른 창을 열거나 화면을 캡처하지 마세요. 잘못 감지되었다면 시험이 끝난 뒤 운영자에게 알려 주세요."}
        </p>

        <div className="mt-6 flex justify-end">
          {stopped ? (
            <Link
              href="/design10"
              className="inline-flex h-10 items-center rounded-[2px] bg-exam-text px-5 text-[13px] font-bold text-white hover:bg-exam-text/90"
            >
              내 진단으로
            </Link>
          ) : (
            <Link
              href={to(near ? "stopped" : "high")}
              className="inline-flex h-10 items-center rounded-[2px] bg-exam-text px-5 text-[13px] font-bold text-white hover:bg-exam-text/90"
            >
              확인하고 계속 풀기
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GuardCbt({ state }: { state: string }) {
  const s = states[state] ?? states[""];
  return (
    <ExamFrame name={NAME} subject={matchMeta.name} clock={{ remain: MATCH_REMAIN, limitMin: matchMeta.limitMin }}>
      <Sheet
        order={slotOrder}
        open={slotOrder}
        padList={slotOrder}
        screens={slotScreens}
        at={slotAt}
        answers={slotBefore}
        lastLabel="제출하기"
      />
      <GuardDialog hits={s.hits} />
    </ExamFrame>
  );
}
