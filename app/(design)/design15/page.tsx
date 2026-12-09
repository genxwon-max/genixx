import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";

export const metadata: Metadata = {
  title: "디자인 화면 목록 15",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 15 (/design15) — 2026-12-09 보호자 홈 「학생으로 진단할까요?」 창 다듬기, 최종 제출 뒤 안내, 결과 리포트 나오는 날 · 보는 법, 학생 목록 칸 맞추기(사용자 요청).
 * 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design15"로 적는다.
 */
export default function Design15IndexPage() {
  return <DesignIndex area="design15" title="디자인 화면 목록 15" />;
}
