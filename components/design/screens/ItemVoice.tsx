"use client";

import { designLinks } from "@/lib/designScreens";
import type { Question } from "@/lib/itemStore";
import { FormRow } from "@/components/admin2/ui";
import ItemDetail from "@/app/(admin2)/admin2/items/[id]/ItemDetail";
import type { QuestionExtra } from "@/app/(admin2)/admin2/items/[id]/QuestionEditor";
import ConsoleFrame from "../ConsoleFrame";
import { itemOf, s1, s2, s3, s4 } from "./ItemCard";

/**
 * 문항 출제 상세 · 문항마다 「음성 입력」(실제 주소 /admin2/items/[문항]) — 디자인 10(2026-12-04 요청).
 *
 * 체크 하나로 켜고 끈다. 켠 문항은 CBT의 글 칸(빈칸 · 쓰는 칸)에 「음성 입력」 단추가 서고,
 * 끈 문항은 서지 않는다(lib/exam.ts의 Question.dictate · components/exam/AnswerMedia.tsx).
 *
 *   단일 문항   분류 맨 아래 「음성 입력」 줄
 *   세트        문항 목록의 「음성 입력」 칸 — 문항마다 체크한다. 들어간 문항 상세에도 같은 줄이 선다
 *   객관식      쓰는 칸이 없어 음성 입력을 쓰지 않는다 — 체크 칸 대신 「—」 · 「객관식은 쓰지 않습니다」
 *
 * 화면은 실제 조각(ItemDetail)이고 저장되지 않는다. 값은 시안만의 칸(dictate)에 든다.
 */

type VoiceQuestion = Question & { dictate?: boolean };

function VoiceRow({ q, disabled, onChange }: { q: VoiceQuestion; disabled: boolean; onChange: (next: Question) => void }) {
  if (q.type === "choice") {
    return (
      <FormRow label="음성 입력">
        <div className="a2-cell-pad a2-t-sm text-(--a2-ink-3)">객관식은 음성 입력을 쓰지 않습니다.</div>
      </FormRow>
    );
  }
  return (
    <FormRow
      label="음성 입력"
      hint={
        q.dictate
          ? "CBT에서 답 칸 옆에 「음성 입력」 단추가 나옵니다. 말한 것이 글로 입력됩니다."
          : "CBT에서 「음성 입력」 단추가 나오지 않습니다."
      }
    >
      <div className="a2-cell-pad">
        <label className="a2-choice">
          <input
            type="checkbox"
            checked={!!q.dictate}
            disabled={disabled}
            onChange={(e) => onChange({ ...q, dictate: e.target.checked } as VoiceQuestion)}
          />
          사용
        </label>
      </div>
    </FormRow>
  );
}

const voiceExtra: QuestionExtra = {
  head: "음성 입력",
  width: "6rem",
  row: (p) => <VoiceRow key={p.q.id} {...p} />,
  cell: ({ q, k, disabled, onChange }) => {
    const v = q as VoiceQuestion;
    if (v.type === "choice") {
      return (
        <span className="text-(--a2-ink-3)" title="객관식은 음성 입력을 쓰지 않습니다">
          —
        </span>
      );
    }
    return (
      <label className="a2-choice">
        <input
          type="checkbox"
          checked={!!v.dictate}
          disabled={disabled}
          aria-label={`문항 ${k + 1} 음성 입력`}
          onChange={(e) => onChange({ ...v, dictate: e.target.checked } as VoiceQuestion)}
        />
        사용
      </label>
    );
  },
};

/* ───────────────────────── 예시 — 3학년 국어 「생생하게 표현해요」 ───────────────────────── */

const on = (q: Question): VoiceQuestion => ({ ...q, dictate: true });

const samples: Record<string, ReturnType<typeof itemOf>> = {
  "": itemOf([s3], { id: "IT-D10-01" }),
  on: itemOf([on(s3)], { id: "IT-D10-01" }),
  set: itemOf([s1, s2, on(s3), on(s4)], { id: "IT-D10-02" }),
  "set/q3": itemOf([s1, s2, on(s3), on(s4)], { id: "IT-D10-02" }),
};

const listHref = designLinks("authoring-dates")();

export default function ItemVoice({ state }: { state: string }) {
  const item = samples[state] ?? samples[""];
  return (
    <ConsoleFrame at="/admin2/authoring">
      <ItemDetail
        key={state}
        id={item.id}
        demo={item}
        backHref={listHref}
        openQuestion={state === "set/q3" ? "q3" : undefined}
        questionExtra={voiceExtra}
      />
    </ConsoleFrame>
  );
}
