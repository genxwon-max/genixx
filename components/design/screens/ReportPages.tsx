"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { designLinks } from "@/lib/designScreens";
import { PaperPage } from "./ReportSection";
import { PAPER } from "./reportLayout";
import { editions } from "./reportSections";

/**
 * 조립 규칙 → 전체 미리 보기 — 디자인 16(2026-12-12 요청). 배치한 리포트를 처음부터 끝까지 넘겨 본다.
 * 「인쇄 · PDF」는 브라우저 인쇄 창을 연다. 종이 크기 그대로 한 쪽에 한 장씩 나온다.
 *
 * 상태  preview  정밀본 17쪽 · preview/brief  요약본 3쪽
 */

const to = designLinks("report-builder");

export default function ReportPages({ state }: { state: string }) {
  const brief = state.endsWith("brief");
  const { name, label, pages } = editions[brief ? 1 : 0];
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setZoom(Math.min(1, (el.clientWidth - 32) / PAPER.w));
    read();
    const ob = new ResizeObserver(read);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  return (
    <div className="min-h-screen bg-(--a2-bg) print:bg-white">
      {/* 인쇄는 화면에 맞춘 배율을 풀고 종이 크기로 — 줄인 채 두면 줄이기 전 높이로 쪽이 나뉘어 아래가 잘린다 */}
      <style>{`@media print {
        @page { size: A4; margin: 0 }
        .rp-sheet { break-after: page; break-inside: avoid; overflow: hidden; margin: 0 !important; box-shadow: none !important }
        .rp-sheet:last-child { break-after: auto }
        .rp-sheet, .rp-sheet > div, .rp-sheet > div > div { width: 210mm !important; height: 296.9mm !important; transform: none !important }
        * { print-color-adjust: exact; -webkit-print-color-adjust: exact }
      }`}</style>
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-(--a2-line) bg-white px-4 py-2.5 print:hidden">
        <Link href={to(brief ? "brief" : "")} className="a2-btn">
          ← 리포트 배치
        </Link>
        <h1 className="a2-t-md font-bold">
          {label} <span className="a2-mono text-(--a2-ink-3)">{pages.length}쪽</span>
        </h1>
        <span className="ml-auto a2-t-sm text-(--a2-ink-3)">AI가 쓰는 글은 예시입니다</span>
        <button type="button" className="a2-btn a2-btn-primary" onClick={() => window.print()}>
          인쇄 · PDF
        </button>
      </header>
      <div ref={box} className="py-5 print:p-0">
        {pages.map((p, i) => (
          <div key={p.id} id={p.id} className="rp-sheet mx-auto mb-5 shadow-[var(--a2-shadow)]" style={{ width: PAPER.w * zoom }}>
            <PaperPage page={p} no={i + 1} total={pages.length} doc={name} scale={zoom} />
          </div>
        ))}
      </div>
    </div>
  );
}
