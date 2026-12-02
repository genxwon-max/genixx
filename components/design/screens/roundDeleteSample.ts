import { roundStates, rounds, type Round, type RoundState } from "@/lib/admin";
import { seedForms } from "@/lib/formStore";
import type { RoundPlan } from "@/lib/roundPlanStore";

/**
 * 진단 회차 삭제 디자인(/design8)의 값.
 *
 * 저장소를 읽지 않는다. 회차는 코드에 박힌 넷(lib/admin.ts)에, 지울 수 있는 회차가 여럿 보이게 예시 둘을
 * 얹은 것이다.
 */

const extra: Round[] = [
  {
    id: "2027-1",
    label: "2027 1회차",
    period: "2027.02.01 – 02.28",
    opensOn: "2027-02-01",
    closesOn: "2027-02-28",
    state: "draft",
    target: 900,
    submitted: 0,
    graded: 0,
    published: 0,
  },
  {
    id: "2025-4",
    label: "2025 파일럿 4회차",
    period: "2025.11.01 – 11.30",
    opensOn: "2025-11-01",
    closesOn: "2025-11-30",
    state: "closed",
    target: 640,
    submitted: 602,
    graded: 602,
    published: 602,
  },
];

/** 최신 회차가 앞에 온다 */
export const sampleRounds: Round[] = [...extra, ...rounds].sort((a, b) =>
  b.opensOn.localeCompare(a.opensOn),
);

export const samplePlan = (r: Round): RoundPlan => ({
  round: r.id,
  state: r.state,
  opensOn: r.opensOn,
  closesOn: r.closesOn,
  ...(r.id === "2027-1" ? { price: 49000, salePrice: 39000 } : null),
  log: [],
});

export const formsOf = (id: string) => seedForms.filter((f) => f.round === id);

/**
 * 지울 수 없는 까닭 — 지울 수 있으면 null.
 *
 * 「진행중」은 저장소의 정의(lib/admin.ts roundStates)를 따른다. 응시 중(open)과 채점 중(grading)이 모두
 * 「진행중」이고, 대기중 · 마감은 지울 수 있다.
 */
export function blockedReason(state: RoundState): string | null {
  if (roundStates[state].label !== "진행중") return null;
  return state === "grading"
    ? "채점 중인 회차는 삭제할 수 없습니다. 마감한 뒤 삭제해 주세요."
    : "응시 중인 회차는 삭제할 수 없습니다. 마감한 뒤 삭제해 주세요.";
}

/** 지우는 길은 이것 하나다 — 진행중 회차의 번호가 섞여 들어와도 빠진다 */
export const onlyDeletable = (ids: string[]) =>
  ids.filter((id) => {
    const r = sampleRounds.find((x) => x.id === id);
    return r != null && blockedReason(r.state) === null;
  });

/* 지워 본 것 — 목록과 상세를 오갈 때 이어지게 이 탭의 메모리에만 둔다. 새로고침하거나 /design8로 돌아가면
   처음으로 돌아간다 */
let gone: string[] = [];
let said: string | null = null;

export const remembered = () => ({ gone, said });

export function remember(next: string[], notice: string | null = null) {
  gone = next;
  said = notice;
}

/** 안내 띠는 한 번만 — 목록이 세운 뒤에 지운다 */
export function hush() {
  said = null;
}
