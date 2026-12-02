"use client";

import { useRouter } from "next/navigation";
import { examFee, type CatalogRound } from "@/lib/catalogRounds";
import { designLinks, via2 } from "@/lib/designScreens";
import ConfirmDialog from "@/components/account/ConfirmDialog";
import { applyAction, type ApplyAction } from "@/components/exam/ApplyFlow";
import { CatalogView, type FeeFilter } from "@/components/exam/ExamCatalog";
import { Head } from "@/components/student/self";
import TasteButton from "@/components/student/TasteButton";
import DashFrame from "../DashFrame";
import { inDesign } from "./Catalogs";
import { flowRound, flowStudent, flowWallets } from "./studentFlow";

/**
 * 진단 접수 (실제 주소 /student/apply) — 맛보기 단추와 학교급 · 학년 칩 시안(/design8, 2026-12-02 사용자 요청).
 *
 * ── 바꾼 것 ──
 * · 줄마다 있던 「무료로 풀어보기」를 머리 오른쪽 「맛보기 풀어보기」 하나로 올렸다. 정식 접수(파란 단추)와
 *   헷갈리지 않게 연한 노란 판을 쓰고, 마우스를 올리면 색만 조금 진해진다.
 * · 왼쪽 「학년 선택」 칸을 걷고 검색 칸 맨 위에 「학교급(초등 · 중학 · 고등) → 학년」 칩 두 줄을 세웠다.
 *   초3~6 · 중1~3 · 고1~3을 한 줄에 늘어놓으면 칩이 열 개가 넘는다. 처음에는 내 학년이 골라져 있다.
 * · 로그인하지 않은 사람에게 「학생 코드로 접속」을 권하던 줄을 걷었다.
 *
 * 회차 · 학생 · 응시권은 /design3의 응시료 조회 조건 시안(StudentApplyFee)과 같다. 중학교 · 고등학교
 * 진단은 아직 예시 회차에 없어 그 칩을 고르면 빈 목록이 선다.
 */

const free = (r: CatalogRound): CatalogRound => ({ ...r, price: 0, salePrice: null });

const rounds: CatalogRound[] = [
  flowRound("2027-1"),
  free({
    ...flowRound("2026-4"),
    id: "2026-F",
    label: "2026 가을 무료",
    opensOn: "2026-10-01",
    closesOn: "2026-11-30",
  }),
  flowRound("2026-4"),
  flowRound("2026-3"),
  free(flowRound("2026-2")),
  flowRound("2026-1"),
  free(flowRound("2025-4")),
  flowRound("2025-3"),
];

const to = designLinks("student-apply-taste");

const initialOf: Record<string, { fee?: FeeFilter; other?: string }> = {
  "": {},
  pay: {},
  free: { fee: "free" },
  middle: { other: "중학교 1학년" },
  high: { other: "고등학교 2학년" },
};

/** 접수한 줄의 「내 진단에서 보기」 — /design2에 그 진단의 카드 화면이 있으면 그쪽으로(via2) */
const toDesign2 = (a: ApplyAction): ApplyAction => (a.kind === "done" ? { ...a, href: via2(a.href) } : a);

export default function StudentApplyTaste({ state }: { state: string }) {
  const router = useRouter();

  return (
    <DashFrame who="student" at="/student/apply" unread={2} bellHref={via2("/design/student/alerts")}>
      <Head
        title="진단 접수"
        lead="학교급과 학년을 골라 접수합니다. 응시권이 있으면 유료 진단으로, 없으면 무료 진단으로 접수되고, 접수한 진단은 「내 진단」에서 응시합니다."
        right={<TasteButton href={`/exam/session/trial/2026-4/${flowStudent.track}`} />}
      />

      <CatalogView
        /* 상태가 바뀌면 걸어 둔 조건도 그 상태의 처음 모양으로 돌아가야 한다 */
        key={state}
        rounds={rounds}
        skin="dash"
        mine={flowStudent.track}
        gradeChips
        feeFilter
        initial={initialOf[state] ?? {}}
        actionOf={(round, track) =>
          toDesign2(inDesign(applyAction(round, track, flowWallets.ticket, false), round, track))
        }
        /* 무료는 지금처럼 접수 창, 유료는 「결제가 필요한 진단입니다」 — 보호자가 연 학생 화면에서는
           응시권 대신 결제로 보낸다(2026-12-02 사용자 요청) */
        onApply={(round) =>
          examFee(round) === 0
            ? router.push(via2("/design/student/apply/confirm/free"))
            : router.push(to("pay"))
        }
      />

      {state === "pay" && (
        <ConfirmDialog
          title="결제가 필요한 진단입니다"
          confirmLabel="결제하러 가기"
          cancelLabel="닫기"
          body={
            <>
              이 진단은 유료입니다. 보호자가 결제를 마치면{" "}
              <b className="text-soft-ink">{flowStudent.name}</b> 학생 앞으로 바로 접수됩니다. 학생은
              이미 정해져 있어 결제 화면에서 다시 고르지 않습니다.
            </>
          }
          onCancel={() => router.push(to())}
          onConfirm={() => router.push("/design8/my/payments/checkout")}
        />
      )}
    </DashFrame>
  );
}
