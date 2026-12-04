import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";

export const metadata: Metadata = {
  title: "디자인 화면 목록 9",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 9 (/design9) — 2026-12-03 회원 채점 다듬기(사용자 요청).
 * 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design9"로 적는다.
 */
export default function Design9IndexPage() {
  return <DesignIndex area="design9" title="디자인 화면 목록 9" />;
}
