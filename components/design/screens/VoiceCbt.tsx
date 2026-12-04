"use client";

import { slotQuestion } from "@/lib/examDesign";
import type { Question } from "@/lib/exam";
import ExamFrame from "../ExamFrame";
import { MATCH_REMAIN, NAME, Sheet, matchMeta, slotAt, slotBefore, slotOrder, slotScreens } from "./ExamSessions";

/**
 * CBT · 문항마다 켜고 끄는 「음성 입력」(실제 주소 /exam/session/paid) — 디자인 10(2026-12-04 요청).
 *
 * 문항 출제에서 「음성 입력」을 체크한 문항에만 글 칸의 「음성 입력」 단추가 선다(Question.dictate).
 * 화면은 실제 응시 화면 조각(QuestionBody · AnswerMedia)이다 — 단추도 실제 단추다.
 *   크기       문장 안 빈칸 옆 단추와 쓰는 칸 아래 단추가 같은 크기
 *   누르면     녹음 단추처럼 붉은 「■ 멈추기」가 되고, 멈추면 「음성 입력을 마쳤습니다」
 *   다음       「멈추기」를 누르지 않고 「다음」으로 넘어가도 저절로 멈추고, 말한 것은 답 칸에 남는다
 * 음성 인식이 되는 브라우저(크롬 · 엣지 · 사파리)에서만 단추가 보인다.
 */
export default function VoiceCbt({ state }: { state: string }) {
  const on = state !== "off";
  const q: Question = { ...slotQuestion, dictate: on };
  const swap = (x: Question) => (x === slotQuestion ? q : x);
  const order = slotOrder.map(swap);
  return (
    <ExamFrame name={NAME} subject={matchMeta.name} clock={{ remain: MATCH_REMAIN, limitMin: matchMeta.limitMin }}>
      <Sheet
        key={state}
        order={order}
        open={order}
        padList={order}
        screens={slotScreens.map((sc) => sc.map(swap))}
        at={slotAt}
        answers={slotBefore}
        lastLabel="제출하기"
      />
    </ExamFrame>
  );
}
