"use client";

import { useState } from "react";
import { roundStates } from "@/lib/admin";
import { stateLabel, type ItemDraft } from "@/lib/itemStore";
import { seedForms } from "@/lib/formStore";
import ItemBank from "@/app/(admin2)/admin2/items/ItemBank";
import ConsoleFrame, { ConsoleDialog } from "../ConsoleFrame";
import { datedItems } from "./datedItems";
import { sampleRounds } from "./roundDeleteSample";

/**
 * 문항 은행 · 문항 선택 삭제(실제 주소 /admin2/items) — 디자인 10(2026-12-05 요청).
 *
 * 문항 은행 표에서 체크한 문항을 「선택 삭제」로 지운다. 체크는 「비슷한 문항 만들기」와 같은 체크다.
 *   지울 수 없는 문항   **진행중 회차(응시 중 · 채점 중)의 검사지에 담긴 문항** — 확인 창이 따로 적고 빼고 지운다
 *   확인 창            지울 문항 · 함께 지워지는 것 · 되돌릴 수 없음
 *   삭제 뒤            표에서 빠지고 초록 띠로 알린다
 *
 * 화면은 실제 조각(ItemBank)이고 저장되지 않는다.
 */

const running = new Set(sampleRounds.filter((r) => roundStates[r.state].label === "진행중").map((r) => r.id));
/** 진행중 회차의 검사지 이름 — 그 문항을 지울 수 없는 까닭 */
const lockedBy = (id: string) =>
  seedForms.find((f) => running.has(f.round) && f.itemIds.includes(id))?.title ?? null;

const byId = (ids: string[]) => datedItems.filter((i) => ids.includes(i.id));
const free = datedItems.filter((i) => !lockedBy(i.id) && i.state !== "approved");
const locked = datedItems.find((i) => lockedBy(i.id));
/** 예시로 골라 둔 셋 — 지울 수 있는 둘과 진행중 회차에 담긴 하나 */
const PICK = [...free.slice(0, 2).map((i) => i.id), ...(locked ? [locked.id] : [])];

const views: Record<string, { chosen?: string[]; asking?: boolean; gone?: string[] }> = {
  "": {},
  selected: { chosen: PICK },
  confirm: { chosen: PICK, asking: true },
  done: { gone: PICK.filter((id) => !lockedBy(id)) },
};

const bad = { color: "var(--a2-danger)" };
const name = (i: ItemDraft) => i.code || i.id;

function DeleteDialog({ targets, onDelete, onClose }: { targets: ItemDraft[]; onDelete: () => void; onClose: () => void }) {
  const ok = targets.filter((i) => !lockedBy(i.id));
  const kept = targets.filter((i) => lockedBy(i.id));
  return (
    <ConsoleDialog
      width="max-w-2xl"
      title={ok.length === 1 ? "이 문항을 삭제할까요?" : `문항 ${ok.length}개를 삭제할까요?`}
      actions={
        <>
          <button type="button" className="a2-btn" autoFocus onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className="a2-btn a2-btn-primary"
            style={{ background: "var(--a2-danger)", borderColor: "var(--a2-danger)" }}
            disabled={ok.length === 0}
            onClick={onDelete}
          >
            {ok.length === 1 ? "삭제" : `${ok.length}개 삭제`}
          </button>
        </>
      }
    >
      <ul className="max-h-48 divide-y divide-(--a2-line) overflow-y-auto border border-(--a2-line)">
        {ok.map((i) => (
          <li key={i.id} className="flex items-baseline gap-3 px-2.5 py-1.5">
            <b className="a2-mono shrink-0 text-(--a2-ink)">{name(i)}</b>
            <span className="min-w-0 truncate">{i.stem || "발문 없음 — 작성 중"}</span>
            <span className="ml-auto shrink-0 text-(--a2-ink-3)">{stateLabel[i.state]}</span>
          </li>
        ))}
      </ul>

      {kept.length > 0 && (
        <>
          <p className="mt-3 font-bold text-(--a2-ink)">삭제할 수 없는 문항 {kept.length}개 — 빼고 지웁니다</p>
          <ul className="mt-1 grid gap-0.5">
            {kept.map((i) => (
              <li key={i.id}>
                · <b className="a2-mono">{name(i)}</b> — 진행중 회차의 검사지 「{lockedBy(i.id)}」에 담겨 있습니다.
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-3 font-bold text-(--a2-ink)">함께 지워지는 것</p>
      <ul className="mt-1 grid gap-0.5">
        <li>· 문항 본문 · 보기 · 정답 · 채점 기준(루브릭)</li>
        <li>· 검수 의견 · 수정 기록</li>
      </ul>
      <p className="mt-2 text-(--a2-ink-3)">이미 마감한 회차의 답안 · 채점 · 리포트는 지워지지 않습니다.</p>

      <p className="a2-note mt-3" style={{ borderLeftColor: "var(--a2-danger)" }}>
        <b style={bad}>삭제하면 되돌릴 수 없습니다.</b> 쓰지 않을 승인 문항은 지우지 말고 「사용 중지」로 두세요.
      </p>
    </ConsoleDialog>
  );
}

export default function ItemBankDelete({ state }: { state: string }) {
  const v = views[state] ?? views[""];
  return <Bank key={state} chosen={v.chosen ?? []} asking={v.asking ?? false} gone={v.gone ?? []} />;
}

function Bank({ chosen: start, asking: startAsking, gone: startGone }: { chosen: string[]; asking: boolean; gone: string[] }) {
  const [gone, setGone] = useState(startGone);
  const [asking, setAsking] = useState(startAsking);
  const [notice, setNotice] = useState(
    startGone.length > 0 ? `문항 ${startGone.length}개를 삭제했습니다.` : null,
  );
  const items = datedItems.filter((i) => !gone.includes(i.id));
  /* 확인 창은 표가 들고 있는 고른 줄을 받아야 한다 — 표 단추가 열 때 그 값을 붙든다 */
  const [targets, setTargets] = useState<string[]>(startAsking ? start : []);

  return (
    <ConsoleFrame at="/admin2/items">
      <ItemBank
        items={items}
        chosen={start}
        dates
        notice={
          notice && (
            <p role="status" className="a2-note mx-4 mb-3" style={{ borderLeftColor: "var(--a2-ok)" }}>
              <b>{notice}</b>
            </p>
          )
        }
        extraAction={({ chosen, clear }) => (
          <>
            <button
              type="button"
              className="a2-btn a2-btn-sm a2-btn-danger"
              disabled={chosen.length === 0}
              title={chosen.length === 0 ? "삭제할 문항을 먼저 선택해 주세요" : undefined}
              onClick={() => {
                setTargets(chosen);
                setAsking(true);
              }}
            >
              선택 삭제
            </button>
            {asking && targets.length > 0 && (
              <DeleteDialog
                targets={byId(targets)}
                onClose={() => setAsking(false)}
                onDelete={() => {
                  const out = targets.filter((id) => !lockedBy(id));
                  setGone((g) => [...g, ...out]);
                  setNotice(`문항 ${out.length}개를 삭제했습니다.`);
                  setAsking(false);
                  clear();
                }}
              />
            )}
          </>
        )}
      />
    </ConsoleFrame>
  );
}
