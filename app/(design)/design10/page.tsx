import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";

export const metadata: Metadata = {
  title: "디자인 화면 목록 10",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 10 (/design10) — 2026-12-04 문항마다 음성 사용 · CBT 듣기 문항(사용자 요청).
 * 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design10"로 적는다.
 */
export default function Design10IndexPage() {
  return <DesignIndex area="design10" title="디자인 화면 목록 10" />;
}
