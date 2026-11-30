import type { Metadata } from "next";
import Frame4 from "@/components/design4/Frame4";
import NoticeView from "@/components/design4/community/NoticeView";

export const metadata: Metadata = { title: "공지사항", robots: { index: false, follow: false } };

/** 학부모 안내 공지 — 첫 화면 팝업을 누르면 여기로 온다(2026-11-30 사용자 요청). 모양은 /design4의 공지 글과 같다 */
export default function ParentGuideNoticePage() {
  return (
    <Frame4>
      <NoticeView id="NT-parent-guide" />
    </Frame4>
  );
}
