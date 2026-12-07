import type { Metadata } from "next";
import DesignIndex from "@/components/design/DesignIndex";

export const metadata: Metadata = {
  title: "디자인 화면 목록 11",
  robots: { index: false, follow: false },
};

/**
 * 디자인 화면 목록 11 (/design11) — 2026-12-07 새 공지의 썸네일 · 링크 열기 방식, 1:1 문의의 카카오톡 채널, CBT 수학 기호 판, 최종 제출 학부모 설문 이메일, 정답과 해설의 「진단 결과」 단추, 리포트 승인의 「정밀본 보기」 이동 링크(사용자 요청).
 * 이 구역에 두는 화면은 lib/designScreens.ts에서 area: "design11"로 적는다.
 */
export default function Design11IndexPage() {
  return <DesignIndex area="design11" title="디자인 화면 목록 11" />;
}
