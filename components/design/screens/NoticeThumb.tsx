"use client";

import { useState } from "react";
import BodyEditor from "@/components/admin2/BodyEditor";
import type { BodyValue } from "@/components/admin2/BodyEditor";
import { Body, FormRow, PageHead, Panel } from "@/components/admin2/ui";
import ConsoleFrame from "../ConsoleFrame";

/**
 * 새 공지 · 썸네일 칸과 링크 열기 방식(실제 주소 /admin2/notices/new) — 디자인 11(2026-12-07 요청).
 *
 * 지금 공지 폼에는 제목 · 게시일 · 노출 · 팝업 · 본문만 있다. 두 칸을 더했다.
 *   썸네일      이미지 올리기(JPG · PNG · WEBP) · 미리보기 · 바꾸기 · 지우기 · 권장 크기와 용량.
 *               공지 팝업과 공지 목록에 쓴다. 없으면 지금처럼 글만 보인다
 *   링크        공지(팝업 · 썸네일)를 눌렀을 때 갈 주소와 「현재 탭 / 새 탭」.
 *               기본은 현재 탭, 바깥 사이트(https://)는 새 탭을 권한다. 비우면 공지 본문을 연다
 * 「미리보기」를 누르면 사용자 화면에 뜨는 팝업을 그대로 보여 준다.
 *
 * 값은 예시이고 저장되지 않는다.
 */

const THUMB = "/design7/parent-guide-notice.png";

type V = {
  title: string;
  postedOn: string;
  shown: boolean;
  pinned: boolean;
  popup: boolean;
  thumb: string | null;
  link: string;
  newTab: boolean;
  body: BodyValue;
};

const blank: V = {
  title: "",
  postedOn: "2026-12-07",
  shown: false,
  pinned: false,
  popup: false,
  thumb: null,
  link: "",
  newTab: false,
  body: { mode: "text", body: "", images: [] },
};

const filled: V = {
  title: "처음 오신 학부모님, 이렇게 시작하세요",
  postedOn: "2026-12-07",
  shown: true,
  pinned: true,
  popup: true,
  thumb: THUMB,
  link: "https://pf.kakao.com/_mojai",
  newTab: true,
  body: {
    mode: "text",
    body: "회원가입부터 자녀 등록, 학생 접속코드 발급까지 13단계를 차례로 안내해 드립니다.",
    images: [],
  },
};

const views: Record<string, { v: V; preview?: boolean }> = {
  "": { v: blank },
  filled: { v: filled },
  inner: { v: { ...filled, link: "/support/orientation", newTab: false } },
  preview: { v: filled, preview: true },
};

export default function NoticeThumb({ state }: { state: string }) {
  const s = views[state] ?? views[""];
  return (
    <ConsoleFrame at="/admin2/notices">
      <Form key={state} start={s.v} startPreview={s.preview ?? false} />
    </ConsoleFrame>
  );
}

function Form({ start, startPreview }: { start: V; startPreview: boolean }) {
  const [v, setV] = useState(start);
  const [preview, setPreview] = useState(startPreview);
  const set = <K extends keyof V>(k: K, x: V[K]) => setV((cur) => ({ ...cur, [k]: x }));

  const link = v.link.trim();
  const outside = /^https?:\/\//i.test(link);
  const badLink = link !== "" && !link.startsWith("/") && !outside;

  return (
    <>
      <PageHead
        title={v.title.trim() || "새 공지"}
        back={
          <button type="button" className="a2-btn">
            ← 공지 목록
          </button>
        }
        actions={
          <button type="button" className="a2-btn" onClick={() => setPreview(true)}>
            미리보기
          </button>
        }
      />
      <Body>
        <Panel title="공지" meta="NT-0012" flush>
          <div className="a2-form a2-form-lg">
            <FormRow label="제목" req>
              <input
                className="a2-input a2-input-lg"
                style={{ maxWidth: "32rem" }}
                value={v.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="2026 파일럿 3회차 응시 안내"
              />
            </FormRow>

            <FormRow label="게시일" req>
              <input
                type="date"
                className="a2-input a2-input-lg a2-mono"
                style={{ maxWidth: "11rem" }}
                value={v.postedOn}
                onChange={(e) => set("postedOn", e.target.value)}
              />
            </FormRow>

            <FormRow label="노출">
              <label className="a2-choice">
                <input type="checkbox" checked={v.shown} onChange={(e) => set("shown", e.target.checked)} />
                사용자에게 보입니다
              </label>
              <label className="a2-choice">
                <input type="checkbox" checked={v.pinned} onChange={(e) => set("pinned", e.target.checked)} />
                목록 맨 위에 고정
              </label>
            </FormRow>

            <FormRow label="팝업">
              <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <label className="a2-choice">
                  <input type="radio" name="n11-popup" checked={!v.popup} onChange={() => set("popup", false)} />
                  띄우지 않습니다
                </label>
                <label className="a2-choice">
                  <input
                    type="radio"
                    name="n11-popup"
                    checked={v.popup}
                    disabled={!v.shown}
                    onChange={() => set("popup", true)}
                  />
                  사이트를 열면 팝업으로 띄웁니다
                </label>
              </span>
            </FormRow>

            {/* ── 새 칸 1 · 썸네일 ── */}
            <FormRow
              label={
                <>
                  썸네일 <New />
                </>
              }
              hint="JPG · PNG · WEBP, 5MB 이하. 권장 크기 800 × 800(정사각형). 공지 팝업과 공지 목록에 씁니다. 없으면 글만 보입니다."
            >
              {v.thumb ? (
                <span className="flex flex-wrap items-end gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={v.thumb}
                    alt="썸네일 미리보기"
                    className="h-36 w-36 border border-(--a2-line) object-cover"
                  />
                  <span className="grid gap-1.5">
                    <span className="a2-t-xs text-(--a2-ink-3)">
                      <span className="a2-mono">parent-guide.png</span> · 779 × 781 · 412KB
                    </span>
                    <span className="flex gap-1.5">
                      <button type="button" className="a2-btn a2-btn-sm" onClick={() => set("thumb", THUMB)}>
                        바꾸기
                      </button>
                      <button type="button" className="a2-btn a2-btn-sm a2-btn-danger" onClick={() => set("thumb", null)}>
                        지우기
                      </button>
                    </span>
                  </span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => set("thumb", THUMB)}
                  className="grid h-36 w-36 place-items-center border border-dashed border-(--a2-line-2,#9aa7b4) bg-(--a2-bg-2,#f6f8fa) text-center text-(--a2-ink-3)"
                >
                  <span>
                    <span className="block text-[1.5rem] leading-none">＋</span>
                    <span className="a2-t-sm mt-1 block font-bold">이미지 올리기</span>
                    <span className="a2-t-xs mt-0.5 block">끌어다 놓아도 됩니다</span>
                  </span>
                </button>
              )}
            </FormRow>

            {/* ── 새 칸 2 · 링크 · 열기 방식 ── */}
            <FormRow
              label={
                <>
                  링크 <New />
                </>
              }
              hint="공지(팝업 · 썸네일)를 누르면 갈 곳입니다. 사이트 안 화면은 /로 시작하는 주소, 바깥 사이트는 https://로 적습니다. 비워 두면 공지 본문을 엽니다."
            >
              <input
                className="a2-input a2-input-lg"
                style={{ maxWidth: "26rem" }}
                value={v.link}
                onChange={(e) => {
                  const x = e.target.value;
                  /* 바깥 주소를 적으면 새 탭으로 바꿔 둔다 — 사이트를 떠나지 않게 */
                  setV((cur) => ({ ...cur, link: x, newTab: /^https?:\/\//i.test(x.trim()) ? true : cur.newTab }));
                }}
                placeholder="/service/pricing · https://pf.kakao.com/…"
              />
              <span className="flex w-full flex-wrap items-center gap-x-5 gap-y-1">
                <span className="a2-t-sm font-bold text-(--a2-ink-2)">열기 방식</span>
                <label className="a2-choice">
                  <input
                    type="radio"
                    name="n11-tab"
                    checked={!v.newTab}
                    disabled={link === ""}
                    onChange={() => set("newTab", false)}
                  />
                  현재 탭에서 열기
                </label>
                <label className="a2-choice">
                  <input
                    type="radio"
                    name="n11-tab"
                    checked={v.newTab}
                    disabled={link === ""}
                    onChange={() => set("newTab", true)}
                  />
                  새 탭에서 열기
                </label>
              </span>
              {badLink ? (
                <p className="a2-note w-full" style={{ borderLeftColor: "var(--a2-warn)" }}>
                  <span>쓸 수 없는 주소입니다. /로 시작하는 주소나 https://로 시작하는 주소를 적어 주세요.</span>
                </p>
              ) : outside && !v.newTab ? (
                <p className="a2-note w-full" style={{ borderLeftColor: "var(--a2-warn)" }}>
                  <span>바깥 사이트 주소입니다. 현재 탭으로 열면 사용자가 모두의재능을 떠납니다. 새 탭을 권합니다.</span>
                </p>
              ) : link !== "" ? (
                <p className="a2-note w-full">
                  <span>
                    누르면 <b>{v.newTab ? "새 탭" : "현재 탭"}</b>에서 엽니다 · <b className="a2-mono">{link}</b>
                  </span>
                </p>
              ) : null}
            </FormRow>

            <FormRow label="본문">
              <BodyEditor
                name="n11-body"
                value={v.body}
                disabled={false}
                rows={6}
                placeholder="공지 내용을 적습니다."
                onChange={(patch) => set("body", { ...v.body, ...patch })}
              />
            </FormRow>
          </div>
        </Panel>

        <div className="mt-3 flex items-center justify-end gap-1.5">
          {v.title.trim() === "" && <span className="a2-t-sm mr-2 text-(--a2-ink-3)">제목을 적어야 저장할 수 있습니다.</span>}
          <button type="button" className="a2-btn">
            취소
          </button>
          <button type="button" className="a2-btn a2-btn-primary" disabled={v.title.trim() === ""}>
            저장
          </button>
        </div>
      </Body>

      {preview && <Popup v={v} onClose={() => setPreview(false)} />}
    </>
  );
}

function New() {
  return (
    <span
      className="ml-1 rounded-[2px] px-1 align-middle text-[0.6875rem] font-bold text-white"
      style={{ background: "var(--a2-accent, #0b6bcb)" }}
    >
      추가
    </span>
  );
}

/** 사용자 화면에 뜨는 공지 팝업 — 썸네일이 판을 채우고, 누르면 링크로 간다 */
function Popup({ v, onClose }: { v: V; onClose: () => void }) {
  const link = v.link.trim();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-5" role="dialog" aria-modal="true">
      <div className="grid gap-2">
        <p className="a2-t-xs text-center font-bold text-white">미리보기 · 사용자 화면에 뜨는 팝업</p>
        <div className="w-[22rem] overflow-hidden rounded-[6px] bg-white shadow-[0_20px_60px_rgba(15,23,42,0.35)]">
          <a
            href={link || "#"}
            target={v.newTab ? "_blank" : undefined}
            rel={v.newTab ? "noreferrer" : undefined}
            onClick={(e) => e.preventDefault()}
            className="relative block"
          >
            {v.thumb ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={v.thumb} alt={v.title} className="block aspect-square w-full object-cover" />
            ) : (
              <div className="p-5">
                <b className="block text-[1rem]">{v.title}</b>
                <p className="mt-2 text-[0.875rem] text-slate-600">{v.body.body}</p>
              </div>
            )}
            {link && (
              <span className="absolute bottom-2 right-2 rounded-[3px] bg-slate-900/75 px-2 py-1 text-[0.75rem] font-bold text-white">
                {v.newTab ? "새 탭에서 열림 ↗" : "현재 탭에서 열림 →"}
              </span>
            )}
          </a>
          <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2 text-[0.8125rem] text-slate-600">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" /> 오늘 하루 보지 않기
            </label>
            <button type="button" className="font-bold text-slate-800" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>
        <button type="button" className="a2-btn mx-auto" onClick={onClose}>
          미리보기 닫기
        </button>
      </div>
    </div>
  );
}
