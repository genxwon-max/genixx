"use client";

import { useState } from "react";
import { rubric } from "@/lib/expertStore";
import ConsoleFrame from "../ConsoleFrame";
import { GradeDialog, List, sheets, type Item } from "./GradingLowConf";

/**
 * 회원 채점 · 확신도 0.75 이상 문항도 고치기(실제 주소 /admin2/grading/members) — 디자인 10(2026-12-05 요청).
 *
 * 디자인 9 채점 창은 확신도 0.75 미만 문항만 보여 준다. 그 기본은 그대로 두고, 문항 줄 오른쪽에
 * 「확신도 0.75 이상 문항도 보기」 체크를 더했다.
 *   끔(기본)   확인할 문항만 — 디자인 9와 같다
 *   켬        「AI 확정」 칸 뒤로 AI 점수로 확정된 문항이 점선 단추로 붙는다. 열면 AI 점수가 골라져 있고,
 *             다른 점수를 누르면 「AI 2점 → 1점으로 고칩니다」로 바뀐다. 고친 문항 단추에는 ✎가 붙는다
 *
 * 값은 예시다 — 0412 답안지의 AI 확정 문항 가운데 다섯만 보인다. 점수는 저장되지 않는다.
 */

const sure0412: Item[] = [
  {
    subject: "국어",
    no: 3,
    kind: "단답형",
    max: 2,
    stem: "글에서 글쓴이가 매일 한 ‘작은 습관’ 두 가지를 찾아 쓰시오.",
    answer: "물 마시기, 일기 쓰기",
    ai: "full",
    confidence: 0.96,
    why: "글에 나온 두 습관을 모두 바르게 찾았습니다.",
  },
  {
    subject: "국어",
    no: 11,
    kind: "서술형",
    max: 2,
    stem: "‘꾸준함’이라는 낱말을 넣어 이 글의 중심 생각을 한 문장으로 쓰시오.",
    answer: "꾸준함이 있으면 작은 일도 큰 힘이 된다.",
    ai: "full",
    confidence: 0.88,
    why: "중심 생각을 한 문장으로 썼고 ‘꾸준함’을 넣었습니다.",
  },
  {
    subject: "수학",
    no: 6,
    kind: "단답형",
    max: 2,
    stem: "36 ÷ 4의 몫을 쓰시오.",
    answer: "9",
    ai: "full",
    confidence: 0.99,
    why: "정답과 같습니다.",
  },
  {
    subject: "수학",
    no: 20,
    kind: "서술형",
    max: 2,
    stem: "길이가 1m인 끈을 25cm씩 자르면 몇 도막이 되는지 풀이 과정과 함께 쓰시오.",
    answer: "1m = 100cm\n100 ÷ 25 = 4\n답 4도막",
    ai: "full",
    confidence: 0.84,
    why: "단위를 바꾸고 나눗셈으로 바르게 풀었습니다.",
  },
  {
    subject: "과학",
    no: 9,
    kind: "서술형",
    max: 2,
    stem: "자석에 붙는 물체와 붙지 않는 물체를 하나씩 쓰시오.",
    answer: "붙는 것: 클립\n붙지 않는 것: 지우개",
    ai: "full",
    confidence: 0.91,
    why: "철로 된 클립과 고무 지우개를 바르게 나누었습니다.",
  },
];

const base = sheets[0];
const low = base.items;
const all = [...low, ...sure0412];
/** AI 확정 문항은 AI 점수가 골라져 있다 */
const aiScores = sure0412.map((x) => rubric[x.ai].point);

const views: Record<string, { on: boolean; open: number; fix?: number }> = {
  "": { on: false, open: 0 },
  on: { on: true, open: low.length },
  "on/fix": { on: true, open: low.length + 3, fix: 1 },
};

export default function GradingHigh({ state }: { state: string }) {
  const v = views[state] ?? views[""];
  return (
    <ConsoleFrame at="/admin2/grading/members" hide={["/admin2/grading"]}>
      <List slug="" />
      <Bench key={state} {...v} />
    </ConsoleFrame>
  );
}

function Bench({ on: startOn, open: startOpen, fix }: { on: boolean; open: number; fix?: number }) {
  const [on, setOn] = useState(startOn);
  const [open, setOpen] = useState(startOpen);
  /* 앞의 확인할 문항은 매겨 둔 모습 — 켰을 때 AI 확정 문항은 AI 점수가 골라져 있다 */
  const [scores, setScores] = useState<(number | null)[]>(() => {
    const s = [...base.preset.map((p, k) => (k < startOpen ? p : null)), ...aiScores];
    if (fix !== undefined) s[startOpen] = fix;
    return s;
  });
  const items = on ? all : low;
  const i = Math.min(open, items.length - 1);
  const sheet = { ...base, items };

  return (
    <GradeDialog
      sheet={sheet}
      high={{
        on,
        count: sure0412.length,
        onToggle: () => {
          setOn(!on);
          if (on) setOpen(Math.min(open, low.length - 1));
        },
      }}
      at={1}
      canPrev={i > 0}
      whyHasUrl={false}
      i={i}
      score={scores[i]}
      scores={scores}
      onScore={(p) => setScores((cur) => cur.map((x, k) => (k === i ? p : x)))}
      onNext={() => setOpen(Math.min(i + 1, items.length - 1))}
      onPrev={() => setOpen(Math.max(i - 1, 0))}
      onPick={setOpen}
      onClose={() => {}}
      whyOpen={false}
      onWhy={() => {}}
      onWhyClose={() => {}}
    />
  );
}
