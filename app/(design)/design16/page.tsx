import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";

export const metadata: Metadata = {
  title: "디자인 화면 목록 16",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 16 (/design16) — 2026-12-12 리포트를 섹션으로 나누어 만드는 시안(사용자 요청).
 * 해석 템플릿 = 섹션 하나(글 · 막대 · 육각형 · 표 · 이미지 …), 조립 규칙 = 섹션을 A4 쪽에 끌어다 놓는 편집 화면.
 * 글은 AI가 쓴다 — 템플릿에는 써야 할 내용과 예시, AI 리포트 프롬프트에는 작성 기준 · 지침 파일.
 * 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design16"으로 적는다.
 */
export default function Design16IndexPage() {
  return <DesignIndex area="design16" title="디자인 화면 목록 16" />;
}
