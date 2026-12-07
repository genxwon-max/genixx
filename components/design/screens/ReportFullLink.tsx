"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { designLinks } from "@/lib/designScreens";
import { FormRow } from "@/components/admin2/ui";
import ReportTwoEditions, { ScheduleDialog } from "./ReportTwoEditions";

/**
 * 리포트 승인 · 발행 일정 바꾸기 · 「정밀본 보기」가 갈 곳(실제 주소 /admin2/reports/approval) — 디자인 11(2026-12-07 요청).
 *
 * 요약본 리포트의 「정밀본 보기」 단추는 기본으로 결제 화면으로 간다. 이번 파일럿은 결제 대신 설문으로 받으므로
 * 일정 바꾸기 창에서 그 단추가 갈 링크를 넣을 수 있게 했다.
 *   이동할 곳   결제 화면(기본) · 링크 직접 넣기
 * 상태
 *   ""    창을 연 처음 — 결제 화면(기본)
 *   link  링크(설문 주소)를 넣은 모습 — 결제로 돌리려면 「결제 화면 (기본)」을 다시 고른다
 */

const to = designLinks("report-full-link");
const SURVEY = "https://forms.gle/mojai-pilot-full";

export default function ReportFullLink({ state }: { state: string }) {
  const router = useRouter();
  return (
    <>
      <ReportTwoEditions state="" />
      <ScheduleDialog key={state} onClose={() => router.push(to())} onSave={() => router.push(to())}>
        <LinkRows linked={state === "link"} />
      </ScheduleDialog>
    </>
  );
}

function LinkRows({ linked }: { linked: boolean }) {
  const [mode, setMode] = useState<"pay" | "link">(linked ? "link" : "pay");
  const [url, setUrl] = useState(linked ? SURVEY : "");
  const okUrl = /^https?:\/\/\S+\.\S+/.test(url.trim());

  return (
    <>
      <FormRow
        label="「정밀본 보기」 이동"
        hint={
          mode === "pay"
            ? "요약본 리포트의 「정밀본 보기」를 누르면 정밀본 결제 화면으로 갑니다."
            : "요약본 리포트의 「정밀본 보기」를 누르면 아래 링크가 새 탭으로 열립니다. 결제 화면은 거치지 않습니다."
        }
      >
        <span className="grid w-full gap-2">
          <span className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={mode === "pay"}
              className={`a2-btn a2-btn-sm ${mode === "pay" ? "a2-btn-primary" : ""}`}
              onClick={() => setMode("pay")}
            >
              결제 화면 (기본)
            </button>
            <button
              type="button"
              aria-pressed={mode === "link"}
              className={`a2-btn a2-btn-sm ${mode === "link" ? "a2-btn-primary" : ""}`}
              onClick={() => setMode("link")}
            >
              링크 직접 넣기
            </button>
          </span>
          {mode === "link" && (
            <>
              <input
                aria-label="정밀본 보기 링크"
                className="a2-input"
                placeholder="https:// — 설문 · 신청 페이지 주소"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              {url && !okUrl && <span className="a2-t-xs" style={{ color: "var(--a2-danger, #dc2626)" }}>https://로 시작하는 주소를 넣어 주세요</span>}
            </>
          )}
        </span>
      </FormRow>

    </>
  );
}
