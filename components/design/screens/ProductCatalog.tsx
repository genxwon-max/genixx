"use client";

import Link from "next/link";
import { useState } from "react";
import { designLinks } from "@/lib/designScreens";
import DataTable, { type Col, type Filter } from "@/components/admin2/DataTable";
import { Body, FormRow, PageHead, Panel, Status, Tab, Tag } from "@/components/admin2/ui";
import ConsoleFrame from "../ConsoleFrame";
import {
  campDates,
  campDays,
  describe,
  kindLabel,
  modeLabel,
  partsOf,
  regionLabel,
  payKinds,
  payProducts,
  separatePrice,
  stateLabel,
  won,
  type Camp,
  type CounselMode,
  type PayKind,
  type PayProduct,
  type PayState,
  type Region,
} from "./shopItems";

/**
 * 상품 관리 (실제 주소 /admin2/products) — 디자인 20(2026-12-22 요청).
 *
 * 지금 admin.mojai.kr에서 바꾼 것
 *   종류      응시권 · 리포트 · 묶음 상품 · 정기 구독 → 응시권 · 패키지 · 맞춤학습 · 상담 · 캠프
 *   캠프      구성 대신 국내 · 해외, 일정(시작일 ~ 끝나는 날 · 몇 박) · 장소 · 정원
 *   캠프 혜택  새 칸. 캠프 추가(결제할 때 캠프를 골라 그 값을 더한다) · 캠프 우선 선발
 *   구성      새 칸. 결제하면 학생에게 무엇을 몇 회 주는지 — 이 값대로 이용권이 생긴다
 *   이용 기간  새 칸. 결제일부터 몇 개월
 * 정가 · 한 줄 소개 · 대표 이미지 · 상세 내용 · 판매 기간은 지금 화면의 칸 그대로다.
 *   상품 ID   목록 · 검색 · 수정 화면에서 뺐다
 * 판매중인 상품만 보호자 결제 화면에 나온다.
 */

const to = designLinks("product-catalog");
const tones = { draft: "muted", selling: "ok", hidden: "warn", ended: "muted" } as const;
const states: PayState[] = ["draft", "selling", "hidden", "ended"];
const danger = { color: "var(--a2-danger)" };

const kindOf = (p: PayProduct) => (p.camp ? `캠프 · ${regionLabel[p.camp.region]}` : kindLabel(p.kind));

const perks = (p: PayProduct) => [p.campAdd && "캠프 추가", p.priority && "우선 선발"].filter(Boolean).join(" · ");

const cols: Col<PayProduct>[] = [
  {
    key: "name",
    head: "상품명",
    nowrap: true,
    value: (p) => p.name,
    cell: (p) => (
      <Link href={to(p.id)} className="font-semibold text-(--a2-ink)">
        {p.name}
      </Link>
    ),
  },
  { key: "kind", head: "종류", width: "6rem", nowrap: true, value: kindOf, cell: (p) => <Tag>{kindOf(p)}</Tag> },
  { key: "parts", head: "구성", value: describe, cell: describe },
  {
    key: "priority",
    head: "캠프 혜택",
    width: "10rem",
    nowrap: true,
    value: perks,
    cell: (p) => perks(p) || "—",
  },
  {
    key: "price",
    head: "판매가",
    width: "7.5rem",
    num: true,
    nowrap: true,
    value: (p) => p.price ?? "",
    sort: (p) => p.price ?? -1,
    cell: (p) =>
      p.price === null ? (
        <span style={{ ...danger, fontFamily: "var(--font-sans)" }}>가격 미정</span>
      ) : (
        <span className="a2-num font-semibold text-(--a2-ink)">{won(p.price)}</span>
      ),
  },
  {
    key: "state",
    head: "상태",
    width: "6rem",
    nowrap: true,
    value: (p) => stateLabel[p.state],
    cell: (p) => <Status tone={tones[p.state]}>{stateLabel[p.state]}</Status>,
  },
];

const filters: Filter<PayProduct>[] = [
  {
    id: "kind",
    label: "종류",
    options: payKinds.map((k) => ({ value: k.id, label: k.label })),
    match: (p, v) => p.kind === v,
  },
];

export default function ProductCatalog({ state }: { state: string }) {
  return (
    <ConsoleFrame at="/admin2/products">
      {state === "" ? <List /> : <Edit row={payProducts.find((p) => p.id === state)} />}
    </ConsoleFrame>
  );
}

function List() {
  const [tab, setTab] = useState<PayState | "all">("all");
  const rows = payProducts.filter((p) => tab === "all" || p.state === tab);
  return (
    <>
      <PageHead
        title="상품 관리"
        tabsLabel="판매 상태별 조회 조건"
        tabs={(["all", ...states] as const).map((s) => (
          <Tab
            key={s}
            label={s === "all" ? "전체" : stateLabel[s]}
            count={payProducts.filter((p) => s === "all" || p.state === s).length}
            active={tab === s}
            onClick={() => setTab(s)}
          />
        ))}
        actions={
          <>
            <Link href="/admin2/payments" className="a2-btn">
              결제 내역
            </Link>
            <Link href={to("new")} className="a2-btn a2-btn-primary">
              상품 등록
            </Link>
          </>
        }
      />
      <DataTable
        key={tab}
        rows={rows}
        cols={cols}
        filters={filters}
        getKey={(p) => p.id}
        rowLink
        searchHint="상품명"
        showCount={false}
        empty="상품이 없습니다."
      />
    </>
  );
}

const digits = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d ? Number(d) : null;
};

const blank: PayProduct = { id: "", kind: "ticket", name: "", ticket: 1, study: 0, counsel: 0, mode: null, price: null, months: null, state: "draft" };

/** 종류를 바꾸면 그 종류의 처음 구성으로 */
const startParts: Record<PayKind, Pick<PayProduct, "ticket" | "study" | "counsel" | "mode" | "camp" | "campAdd" | "priority">> = {
  ticket: { ticket: 1, study: 0, counsel: 0, mode: null, camp: undefined, campAdd: false, priority: false },
  package: { ticket: 4, study: 0, counsel: 0, mode: null, camp: undefined, campAdd: false, priority: false },
  study: { ticket: 0, study: 15, counsel: 0, mode: null, camp: undefined, campAdd: false, priority: false },
  counsel: { ticket: 0, study: 0, counsel: 1, mode: "online", camp: undefined, campAdd: false, priority: false },
  camp: { ticket: 0, study: 0, counsel: 0, mode: null, camp: { region: "domestic", place: "", start: "", end: "", nights: null, seats: null }, campAdd: false, priority: false },
};

function Edit({ row }: { row?: PayProduct }) {
  const [f, setF] = useState<PayProduct>(row ?? blank);
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  const set = (patch: Partial<PayProduct>) => {
    setF({ ...f, ...patch });
    setErrors([]);
    setSaved(false);
  };

  const camp = f.camp;
  const setCamp = (patch: Partial<Camp>) => camp && set({ camp: { ...camp, ...patch } });

  const days = camp ? campDays(camp) : null;
  /* 날짜를 바꾸면 몇 박은 하루 적은 수로 채운다. 8박 10일처럼 다르면 고쳐 적는다 */
  const setDates = (patch: Partial<Pick<Camp, "start" | "end">>) => {
    if (!camp) return;
    const n = campDays({ ...camp, ...patch });
    setCamp({ ...patch, nights: n === null ? null : n - 1 });
  };

  const save = () => {
    const bad: string[] = [];
    if (!f.name.trim()) bad.push("상품명을 넣어 주세요.");
    if (!camp && partsOf(f).length === 0) bad.push("구성을 1회 이상 넣어 주세요.");
    if (camp?.start && camp.end && days === null) bad.push("끝나는 날이 시작일보다 빠릅니다.");
    if (camp && days !== null && camp.nights !== null && camp.nights >= days) bad.push(`${days}일 일정은 ${days - 1}박까지 됩니다.`);
    if (f.kind === "package" && partsOf(f).length < 2) bad.push("패키지는 두 가지 이상을 묶어 주세요.");
    if (f.state === "selling") {
      if (!f.price) bad.push("판매중으로 바꾸려면 판매가를 넣어 주세요.");
      if (camp && (days === null || camp.nights === null || !camp.place.trim() || !camp.seats))
        bad.push("판매중으로 바꾸려면 일정 · 장소 · 정원을 넣어 주세요.");
      if (f.counsel > 0 && !f.mode) bad.push("판매중으로 바꾸려면 상담 방식을 골라 주세요.");
    }
    setErrors(bad);
    setSaved(bad.length === 0);
  };

  const count = (key: "ticket" | "study" | "counsel", label: string) =>
    (f.kind === "package" || f.kind === key) && (
      <label className="inline-flex items-center gap-1.5 a2-t-sm">
        {label}
        <input
          className="a2-input a2-num w-16! text-right"
          inputMode="numeric"
          aria-label={`${label} 회수`}
          value={f[key]}
          onChange={(e) => set({ [key]: digits(e.target.value) ?? 0 })}
        />
        회
      </label>
    );

  const apart = f.kind === "package" ? separatePrice(f) : null;

  return (
    <>
      <PageHead
        title={row ? "상품 수정" : "상품 등록"}
        back={
          <Link href={to()} className="a2-btn">
            ← 상품 관리
          </Link>
        }
      />
      <Body className="grid gap-3">
        {errors.length > 0 && (
          <div className="a2-note" role="alert" style={{ borderLeftColor: "var(--a2-danger)" }}>
            {errors.map((e) => (
              <p key={e} style={danger}>
                {e}
              </p>
            ))}
          </div>
        )}
        {saved && (
          <p className="a2-note" role="status" style={{ borderLeftColor: "var(--a2-ok)" }}>
            저장했습니다.
          </p>
        )}

        <Panel title="상품" flush>
          <div className="a2-form">
            <FormRow label="상품 종류" req>
              {payKinds.map((k) => (
                <label key={k.id} className="a2-choice">
                  <input
                    type="radio"
                    name="kind"
                    checked={f.kind === k.id}
                    onChange={() => set({ kind: k.id, ...startParts[k.id] })}
                  />
                  {k.label}
                </label>
              ))}
            </FormRow>
            <FormRow label="상품명" req>
              <input
                className="a2-input max-w-96"
                aria-label="상품명"
                value={f.name}
                onChange={(e) => set({ name: e.target.value })}
              />
            </FormRow>
            <FormRow label="한 줄 소개">
              <input className="a2-input max-w-120" aria-label="한 줄 소개" />
            </FormRow>
            {camp && (
              <>
                <FormRow label="캠프 구분" req>
                  {(["domestic", "abroad"] as Region[]).map((r) => (
                    <label key={r} className="a2-choice">
                      <input
                        type="radio"
                        name="region"
                        checked={camp.region === r}
                        onChange={() => setCamp({ region: r })}
                      />
                      {regionLabel[r]}
                    </label>
                  ))}
                </FormRow>
                <FormRow label="일정" req hint={days !== null && camp.nights !== null ? campDates(camp) : undefined}>
                  <input
                    type="date"
                    className="a2-input max-w-40"
                    aria-label="시작일"
                    value={camp.start}
                    onChange={(e) => setDates({ start: e.target.value })}
                  />
                  <span className="a2-t-sm text-(--a2-ink-3)">~</span>
                  <input
                    type="date"
                    className="a2-input max-w-40"
                    aria-label="끝나는 날"
                    min={camp.start || undefined}
                    value={camp.end}
                    onChange={(e) => setDates({ end: e.target.value })}
                  />
                  {days !== null && days > 1 && (
                    <span className="inline-flex items-center gap-1.5 a2-t-sm">
                      <input
                        className="a2-input a2-num w-16! text-right"
                        aria-label="몇 박"
                        inputMode="numeric"
                        value={camp.nights ?? ""}
                        onChange={(e) => setCamp({ nights: digits(e.target.value) })}
                      />
                      박 {days}일
                    </span>
                  )}
                </FormRow>
                <FormRow label="장소" req>
                  <input
                    className="a2-input max-w-96"
                    aria-label="장소"
                    value={camp.place}
                    onChange={(e) => setCamp({ place: e.target.value })}
                  />
                </FormRow>
                <FormRow label="정원" req>
                  <input
                    className="a2-input a2-num w-16! text-right"
                    aria-label="정원"
                    inputMode="numeric"
                    value={camp.seats ?? ""}
                    onChange={(e) => setCamp({ seats: digits(e.target.value) })}
                  />
                  <span className="a2-t-sm text-(--a2-ink-3)">명</span>
                </FormRow>
              </>
            )}
            {!camp && (
            <FormRow label="구성" req hint="결제하면 학생에게 이만큼 이용권이 생깁니다.">
              <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {count("ticket", "응시권")}
                {count("study", "맞춤학습")}
                {count("counsel", "상담(1시간)")}
              </span>
            </FormRow>
            )}
            {f.ticket > 0 && (
              <FormRow label="캠프 혜택">
                <label className="a2-choice">
                  <input
                    type="checkbox"
                    checked={!!f.campAdd}
                    onChange={(e) => set({ campAdd: e.target.checked })}
                  />
                  결제할 때 캠프 추가
                </label>
                <label className="a2-choice">
                  <input
                    type="checkbox"
                    checked={!!f.priority}
                    onChange={(e) => set({ priority: e.target.checked })}
                  />
                  캠프 우선 선발
                </label>
              </FormRow>
            )}
            {f.counsel > 0 && (
              <FormRow label="상담 방식" req>
                {(["online", "offline"] as CounselMode[]).map((m) => (
                  <label key={m} className="a2-choice">
                    <input type="radio" name="mode" checked={f.mode === m} onChange={() => set({ mode: m })} />
                    {modeLabel[m]}
                  </label>
                ))}
              </FormRow>
            )}
            <FormRow label="정가">
              <input className="a2-input a2-num max-w-40 text-right" aria-label="정가" inputMode="numeric" />
              <span className="a2-t-sm text-(--a2-ink-3)">원</span>
            </FormRow>
            <FormRow
              label="판매가"
              req
              hint={apart !== null ? `따로 사면 ${won(apart)}` : undefined}
            >
              <input
                className="a2-input a2-num max-w-40 text-right"
                aria-label="판매가"
                inputMode="numeric"
                value={f.price?.toLocaleString("ko-KR") ?? ""}
                onChange={(e) => set({ price: digits(e.target.value) })}
              />
              <span className="a2-t-sm text-(--a2-ink-3)">원</span>
            </FormRow>
            {!camp && (
            <FormRow label="이용 기간">
              <span className="inline-flex items-center gap-1.5 a2-t-sm">
                결제일부터
                <input
                  className="a2-input a2-num w-16! text-right"
                  aria-label="이용 기간 개월 수"
                  inputMode="numeric"
                  value={f.months ?? ""}
                  onChange={(e) => set({ months: digits(e.target.value) })}
                />
                개월
              </span>
            </FormRow>
            )}
            <FormRow label="대표 이미지">
              <input type="file" accept="image/*" aria-label="대표 이미지" className="a2-t-sm" />
            </FormRow>
            <FormRow label="상세 내용">
              <textarea className="a2-input h-32! w-full" rows={5} aria-label="상세 내용" />
            </FormRow>
            <FormRow label="판매 상태" req>
              {states.map((s) => (
                <label key={s} className="a2-choice">
                  <input type="radio" name="state" checked={f.state === s} onChange={() => set({ state: s })} />
                  {stateLabel[s]}
                </label>
              ))}
            </FormRow>
            <FormRow label="판매 기간">
              <input type="date" className="a2-input max-w-40" aria-label="판매 시작일" />
              <span className="a2-t-sm text-(--a2-ink-3)">—</span>
              <input type="date" className="a2-input max-w-40" aria-label="판매 종료일" />
            </FormRow>
          </div>
        </Panel>

        <div className="flex justify-end gap-1.5">
          <Link href={to()} className="a2-btn">
            취소
          </Link>
          <button type="button" className="a2-btn a2-btn-primary" onClick={save}>
            {row ? "저장" : "등록"}
          </button>
        </div>
      </Body>
    </>
  );
}
