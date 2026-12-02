import type { Metadata } from "next";
import ResultRedesign from "@/components/design/screens/ResultRedesign";

export const metadata: Metadata = {
  title: "진단 결과지 다듬기 · 초안",
  robots: { index: false, follow: false },
};

/**
 * 진단 결과지 다듬기 초안 (2026-12-02) — /design8 목록에 넣을지 정하기 전에 보는 자리.
 * 목록(lib/designScreens.ts)에는 아직 올리지 않았다. 넣기로 하면 목록에 올리고 이 자리를 지운다.
 */
export default function ResultDraftPage() {
  return <ResultRedesign />;
}
