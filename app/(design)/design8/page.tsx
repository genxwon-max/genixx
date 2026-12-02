import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";
import RoundDeleteReset from "@/components/design/screens/RoundDeleteReset";

export const metadata: Metadata = {
  title: "디자인 화면 목록 8",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 8 (/design8) — 2026-12-01 진단 회차의 선택 삭제 · 상세 삭제와 문항 검수의 체크, 문항 목록 셋의 구성 · 일시 · 수정일시, 문항 상세의 성취기준 코드 여러 개를 모은 곳(사용자 요청).
 * 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design8"로 적는다.
 */
export default function Design8IndexPage() {
  return (
    <>
      <RoundDeleteReset />
      <DesignIndex area="design8" title="디자인 화면 목록 8" />
    </>
  );
}
