import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";

export const metadata: Metadata = {
  title: "디자인 화면 목록 20",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 20 (/design20) — 2026-12-22 결제와 상품 관리를 새 상품 구성에 맞추기(사용자 요청).
 * 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design20"으로 적는다.
 */
export default function Design20IndexPage() {
  return <DesignIndex area="design20" title="디자인 화면 목록 20" />;
}
