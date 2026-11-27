import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";

export const metadata: Metadata = {
  title: "디자인 화면 목록 5",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 5 (/design5) — 2026-11-26 문항 출제에 「파일 업로드」 · 「지식 베이스」를 얹은 수정분만 따로 모은 곳
 * (사용자 요청). 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design5"로 적는다.
 */
export default function Design5IndexPage() {
  return <DesignIndex area="design5" title="디자인 화면 목록 5" />;
}
