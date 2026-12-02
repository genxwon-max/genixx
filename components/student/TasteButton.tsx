"use client";

import { examWindow } from "@/lib/popup";

/**
 * 맛보기 풀어보기 — 진단 접수 머리 오른쪽 단추(2026-12-02 사용자 요청).
 * 접수하지 않고 그 진단의 1셋트를 실제 응시처럼 별도 창에서 풀어 본다. 줄마다 있던
 * 「무료로 풀어보기」를 머리 하나로 올렸다. 정식 접수와 헷갈리지 않게 파란 단추와 다른 색을 쓴다.
 */
export default function TasteButton({ href }: { href: string }) {
  return (
    <button
      type="button"
      onClick={() => examWindow(href)}
      className="inline-flex items-center gap-3 rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-left transition-colors hover:bg-amber-100/60"
    >
      <span>
        <span className="block text-[14px] font-bold text-amber-900">맛보기 풀어보기</span>
        <span className="block text-[12px] text-amber-800">접수 없이 몇 문항 먼저 풀어 봅니다</span>
      </span>
      <span aria-hidden className="text-amber-700">
        →
      </span>
    </button>
  );
}
