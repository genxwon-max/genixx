"use client";

import { aiAuditable, auditedItem, type ItemDraft } from "@/lib/itemStore";
import ReviewQueue, { type ReviewDemo } from "@/app/(admin2)/admin2/review/ReviewQueue";
import ConsoleFrame from "../ConsoleFrame";
import { datedItems } from "./datedItems";

/**
 * 문항 검수 · 체크해서 AI 검수(실제 주소 /admin2/review) — 디자인(2026-12-01, /design8).
 *
 * 지금 화면은 단추 하나가 AI 검수 대기 전부를 돌린다. 여기서는 **체크한 문항만** 돌린다. 이미 AI 검수를 마쳤거나
 * 두 번을 다 쓴 문항, 승인 · 반려한 문항은 체크할 수 없다.
 *
 * 화면은 실제 조각(ReviewQueue)이고 저장소를 읽지 않는다. 값은 문항 은행의 처음 값이며, 검수 대기가 여럿
 * 보이게 승인된 문항 몇을 검수 대기로 바꾸어 세웠다. AI 검수는 실제 규칙으로 돌고 저장하지 않는다.
 */

const AT = "2026-12-01 10:24";

const approved = datedItems.filter((i) => i.state === "approved" && i.stem);
const lent: Map<string, ItemDraft> = new Map(
  approved.slice(0, 5).map((i, k) => {
    const item: ItemDraft = {
      ...i,
      state: "submitted",
      aiAudit: undefined,
      aiAuditCount: k === 4 ? 2 : 0,
      reviewDraft: undefined,
      reviews: [],
    };
    /* 넷째는 AI 검수를 마쳤고, 다섯째는 두 번을 다 썼다 */
    return [i.id, k === 3 ? auditedItem(item, "2026-11-30 16:10") : item];
  }),
);
const items = datedItems.map((i) => lent.get(i.id) ?? i);

const free = items.filter(aiAuditable).map((i) => i.id);
const two = free.slice(0, 2);
const audit = (ids: string[]) => items.map((i) => (ids.includes(i.id) ? auditedItem(i, AT) : i));

const views: Record<string, ReviewDemo> = {
  "": { items, at: AT },
  selected: { items, chosen: two, at: AT },
  all: { items, chosen: free, at: AT },
  done: { items: audit(two), audited: two, at: AT },
  empty: { items: audit(free), at: AT },
};

export default function ReviewCheck({ state }: { state: string }) {
  return (
    <ConsoleFrame at="/admin2/review">
      <ReviewQueue key={state} demo={views[state] ?? views[""]} />
    </ConsoleFrame>
  );
}
