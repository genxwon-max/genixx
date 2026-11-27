"use client";

import { useSyncExternalStore } from "react";
import { designLinks } from "@/lib/designScreens";
import { codePrefix, importedItem, seedItem, seedItems, type ItemDraft } from "@/lib/itemStore";
import { readWonanHtml } from "@/lib/wonanImport";
import AuthoringView, { type AuthoringDemo } from "@/app/(admin2)/admin2/authoring/AuthoringView";
import ItemDetail from "@/app/(admin2)/admin2/items/[id]/ItemDetail";
import ConsoleFrame from "../ConsoleFrame";
import { SET_FILE, SINGLE_FILE } from "./wonanSample";

/**
 * 문항 출제 · 원안지 업로드(실제 주소 /admin2/authoring) — 디자인(2026-11-26, /design5).
 *
 * 머리 단추 맨 앞에 「지식 베이스」, 「AI 문항 출제」 다음에 「파일 업로드」를 둔다(2026-11-27 이름 바꿈 · 지식 베이스는 단추 자리만). 한글(.hwpx) · 워드(.docx)로 채운 원안지를
 * 올리면 ② ~ ⑬ 칸을 읽어 작성 중 문항으로 등록한다(lib/wonanImport.ts). 한 개만 걸림 없이 들어오면 바로
 * 문항 상세를 열고, 여럿이거나 손볼 곳이 있으면 목록 위 띠에 결과를 적는다.
 *
 * 화면은 실제 조각(app/(admin2)/admin2/authoring/AuthoringView.tsx)이고, 저장소를 읽지 않는다. 목록은
 * 처음 값(seedItems)에 원안지에서 들어온 예시 문항을 얹은 것이고, 파일을 골라도 아무것도 등록하지 않는다.
 */

const DAY = "2026-11-26 10:24";

/** 원안지에서 들어온 예시 — 씨앗 문항의 내용을 빌려 작성 중 · 사람 출제로 다시 세운다 */
function uploaded(ids: string[]): ItemDraft[] {
  return ids
    .map((id, k) => {
      const base = seedItem(id);
      if (!base) return null;
      const item: ItemDraft = {
        ...base,
        id: `IT-UP-DEMO-${k + 1}`,
        state: "draft",
        origin: "human",
        author: "admin.park",
        authorName: "박운영",
        createdAt: DAY,
        updatedAt: DAY,
        reviews: [],
        comments: [],
      };
      return { ...item, code: `${codePrefix(item)}-${String(k + 1).padStart(3, "0")}` };
    })
    .filter((i): i is ItemDraft => i !== null);
}

/* 과목마다 발문이 채워진 승인 문항 하나씩 — 국어 · 수학 · 과학 */
const three = uploaded(
  (["국어", "수학", "과학"] as const)
    .map((s) => seedItems.find((i) => i.subject === s && i.state === "approved" && i.stem)?.id)
    .filter((id): id is string => !!id),
);
const two = three.slice(0, 2);

const views: Record<string, AuthoringDemo> = {
  "": { items: seedItems, uploadHref: designLinks("wonan-upload")("set") },
  reading: { items: seedItems, uploading: true },
  done: {
    items: [...three, ...seedItems],
    upload: { made: 3, warnings: [], errors: [] },
  },
  warn: {
    items: [...two, ...seedItems],
    upload: {
      made: 2,
      errors: [],
      warnings: [
        "국어_3학년_빗방울.hwpx — 그림 2장은 옮기지 않았습니다. 문항 상세에서 붙여 주세요.",
        "수학_4학년_분수.docx — 문항 S2: ⑨에서 정답 번호를 찾지 못했습니다. 문항 상세에서 정답을 골라 주세요.",
        "수학_4학년_분수.docx — ② 대상·교과·단원에서 학년을 찾지 못했습니다.",
      ],
    },
  },
  error: {
    items: seedItems,
    upload: {
      made: 0,
      warnings: [],
      errors: [
        "출제_안내.hwp — 옛 한글 형식(.hwp)은 읽지 못합니다. 한글에서 「다른 이름으로 저장 → HWPX」로 바꿔 올려 주세요.",
        "회의록.docx에서 원안지 칸(① 문항 ID · ③ 인지단계 · ⑦ 문항 …)을 찾지 못했습니다. 원안지 양식으로 쓴 파일인지 확인해 주세요.",
      ],
    },
  },
};

export default function WonanUpload({ state }: { state: string }) {
  if (state === "set" || state === "single") {
    return <UploadedDetail file={state === "set" ? SET_FILE : SINGLE_FILE} />;
  }
  return (
    <ConsoleFrame at="/admin2/authoring">
      <AuthoringView key={state} demo={views[state] ?? views[""]} />
    </ConsoleFrame>
  );
}

/* ── 올린 뒤 — 파일 하나를 읽어 곧바로 그 문항 상세로 ──
   원안지가 세트면 세트 문항 상세(공통 지문 + 문항 목록), 독립이면 독립 문항 상세가 열리고 칸이 다 채워져 있다.
   문항은 실제 읽개(readWonanHtml)가 wonanSample.ts의 원안지를 읽어 만든 것이다. 읽개가 브라우저의 DOMParser를
   쓰므로 서버 렌더에서는 비워 두었다가 브라우저에서 한 번 읽는다(useSyncExternalStore). */

type Sample = { name: string; html: string };
type Read = { item: ItemDraft; warnings: string[] } | null;
const cache = new Map<string, Read>();

function readSample(file: Sample): Read {
  if (!cache.has(file.name)) {
    const { drafts, warnings } = readWonanHtml({ html: file.html }, file.name);
    cache.set(
      file.name,
      drafts[0] ? { item: importedItem(drafts[0], "IT-UP-DEMO", "admin.park", "박서준", DAY), warnings } : null,
    );
  }
  return cache.get(file.name) ?? null;
}

const noSubscribe = () => () => {};

function UploadedDetail({ file }: { file: Sample }) {
  const read = useSyncExternalStore(
    noSubscribe,
    () => readSample(file),
    () => null,
  );
  if (!read) {
    return (
      <ConsoleFrame at="/admin2/authoring">
        <p className="p-6 a2-t-sm text-(--a2-ink-3)">파일 읽는 중…</p>
      </ConsoleFrame>
    );
  }
  const { item, warnings } = read;
  return (
    <ConsoleFrame at="/admin2/authoring">
      <ItemDetail
        id={item.id}
        demo={item}
        notice={
          <div
            className="a2-note flex-col gap-0.5"
            style={{ borderLeftColor: warnings.length ? "var(--a2-warn)" : "var(--a2-ok)" }}
          >
            <b>
              {file.name}을(를) 읽어{" "}
              {item.form === "set" ? `세트 문항(공통 지문 + ${item.questions.length}문항)` : "독립 문항"}으로 채웠습니다.
              칸마다 읽은 값이 맞는지 확인하고 저장해 주세요.
            </b>
            <span>
              자가 체크리스트 12항과 제출 확인은 파일에서 옮기지 않습니다 — 아래 「Ⅱ. 제출 전 자가 체크리스트」에서
              짚고 「검수로 제출」을 누릅니다.
            </span>
            {warnings.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
        }
      />
    </ConsoleFrame>
  );
}
