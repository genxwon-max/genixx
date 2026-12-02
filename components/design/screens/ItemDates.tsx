"use client";

import { designLinks } from "@/lib/designScreens";
import AuthoringView from "@/app/(admin2)/admin2/authoring/AuthoringView";
import ItemBank from "@/app/(admin2)/admin2/items/ItemBank";
import ConsoleFrame from "../ConsoleFrame";
import { datedItems } from "./datedItems";

/**
 * 문항 출제(/admin2/authoring)와 문항 은행(/admin2/items)의 구성 · 일시 · 수정일시 — 디자인(2026-12-01, /design8).
 *
 * 목록에 독립 · 세트(구성) 칸을 펴고, 맨 오른쪽에 두 날짜 칸을 세운다. 문항 검수도 같다(ReviewCheck.tsx). 화면은 실제 조각이고
 * 저장소를 읽지 않는다.
 */

const similarTo = designLinks("ai-authoring");
const uploadTo = designLinks("wonan-upload");

/* 쓰고 있는 예시가 독립뿐이라, 세트 하나를 작성 중으로 세워 「구성」 칸의 두 모습을 함께 보인다 */
const setId = datedItems.find((i) => i.form === "set")?.id;
const writing = datedItems.map((i) => (i.id === setId ? { ...i, state: "draft" as const } : i));

export function AuthoringDates() {
  return (
    <ConsoleFrame at="/admin2/authoring">
      <AuthoringView demo={{ items: writing, uploadHref: uploadTo("set"), dates: true, itemHref: designLinks("standard-codes")() }} />
    </ConsoleFrame>
  );
}

export function BankDates() {
  return (
    <ConsoleFrame at="/admin2/items">
      <ItemBank items={datedItems} hrefOf={() => similarTo("similar/picked")} dates />
    </ConsoleFrame>
  );
}
