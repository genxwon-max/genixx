"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { designLinks } from "@/lib/designScreens";
import SectionTitle from "@/components/exam/SectionTitle";
import { StepBar } from "@/components/account/StepFlow";
import { card, listTd, listTh } from "@/components/account/ui";
import DashFrame from "../DashFrame";
import { TODAY, leftOf, lotsOf, paidCamp, paidProduct, payFor, pickStudents, pickedStudents, students } from "./payPeople";
import { campDates, campProducts, describe, dot, kindLabel, partsOf, payKinds, payProducts, sumPrice, untilDate, won, type PayKind, type PayProduct } from "./shopItems";

/**
 * 결제 · 응시권 · 패키지 · 맞춤학습 · 상담 (실제 주소 /my/payments) — 디자인 20(2026-12-22 요청).
 *
 * 지금 mojai.kr에서 바꾼 것
 *   회차(진단)를 골라 결제하던 것 → 상품을 골라 결제한다. 상품은 콘솔 「상품 관리」의 것이다.
 *   결제가 곧 접수 → 결제하면 학생에게 이용권이 생기고, 응시권은 접수할 때 한 회씩 쓴다.
 *     4회권은 한 번에 다 쓰지 않으므로 결제와 접수를 나누어야 한다.
 *   「진단 접수」는 창을 띄우지 않고 그 학생으로 들어가 접수 목록을 연다. 학생 한 명의 응시권을 결제하면
 *     완료 화면을 거치지 않고 바로 그 목록으로 간다(StudentTicketApply).
 *   같은 학년만 함께 결제 → 학년이 달라도 함께. 응시권에는 학년이 없고, 학년은 접수할 때 맞춘다.
 *   상품을 고르기 전 「무료」 → 「—」.
 *   캠프 → 따로 결제하거나, 응시권 4회 · 패키지를 고를 때 「캠프 추가」로 더한다. 값은 고른 캠프의 것을 더한다.
 *   결제 수단 고르기 → 없앴다. 결제사가 KG이니시스 하나라 고를 것이 없고, 카드 종류는
 *     「결제하기」를 누르면 열리는 KG이니시스 창에서 고른다.
 * ⚠ 시안이다. 결제창은 열리지 않는다.
 */

const to = designLinks("pay-products");
/** 그 학생으로 들어가 진단 접수 목록을 연다 */
const enter = designLinks("student-ticket-apply");

const primary =
  "inline-flex h-11 items-center justify-center rounded-full bg-soft-primary px-6 text-[14px] font-semibold text-white transition-colors hover:bg-soft-primary-dark disabled:cursor-not-allowed disabled:bg-soft-line";
const outline =
  "inline-flex h-11 items-center justify-center rounded-full border border-soft-line bg-white px-6 text-[14px] font-semibold text-soft-ink hover:bg-slate-50";

export default function PayProducts({ state }: { state: string }) {
  return (
    <DashFrame who="parent" at="/my/payments" unread={0} bellHref={to(state)}>
      <div className="mx-auto w-full max-w-[64rem]">
        <header className="mb-6 border-b border-soft-line">
          <h1 className="pb-3 text-[24px] font-bold tracking-tight text-soft-ink">결제</h1>
        </header>
        {state.startsWith("checkout") ? (
          <Checkout first={(state.split("/")[1] as PayKind) ?? "all"} />
        ) : state === "done" ? (
          <Done />
        ) : (
          <Hub />
        )}
      </div>
    </DashFrame>
  );
}

/* ───────────── ① 학생 선택 · 가진 이용권 · 결제 내역 ───────────── */

function Hub() {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const names = students.filter((s) => picked.includes(s.id)).map((s) => s.name);

  return (
    <>
      <StepBar steps={[{ label: "학생 선택", href: to() }, { label: "상품 고르기 · 결제", href: to("checkout") }]} current={0} />

      <SectionTitle>결제할 학생</SectionTitle>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {students.map((s) => {
          const on = picked.includes(s.id);
          return (
            <li key={s.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-[14px] border bg-white p-4 ${on ? "border-soft-primary" : "border-soft-line hover:border-soft-primary"}`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => setPicked(on ? picked.filter((x) => x !== s.id) : [...picked, s.id])}
                  className="h-4 w-4 accent-[#365eef]"
                />
                <span className="text-[15px] font-bold text-soft-ink">{s.name}</span>
                <span className="text-[13px] text-soft-muted">{s.grade}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-4">
        <span className="text-[13.5px] text-soft-muted">
          {names.length > 0 ? `${names.join(" · ")} ${names.length}명` : "결제할 학생을 골라 주세요"}
        </span>
        <button
          type="button"
          disabled={picked.length === 0}
          className={primary}
          onClick={() => {
            pickStudents(picked);
            router.push(to("checkout"));
          }}
        >
          다음
        </button>
      </div>

      <section className="mt-10">
        <SectionTitle>남은 이용권</SectionTitle>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[40rem] border-collapse">
            <thead>
              <tr>
                {["학생", "응시권", "맞춤학습", "상담", ""].map((h) => (
                  <th key={h} className={listTh}>
                    {h || <span className="sr-only">쓰기</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td className={`${listTd} font-semibold text-soft-ink`}>{s.name}</td>
                  {(["ticket", "study", "counsel"] as const).map((kind) => (
                    <td key={kind} className={`${listTd} tabular-nums`}>
                      {leftOf(s, kind) === 0
                        ? "—"
                        : lotsOf(s, kind).map((l, i) => (
                            <span key={i} className="block leading-[1.8]">
                              <b className="font-semibold text-soft-ink">{l.count}회</b>{" "}
                              <span className="text-[12.5px]">{dot(l.until)}까지</span>
                            </span>
                          ))}
                    </td>
                  ))}
                  <td className={listTd}>
                    <span className="flex justify-center gap-4 text-[13px] font-semibold text-soft-primary">
                      {leftOf(s, "ticket") > 0 && (
                        <Link href={enter(s.id)} className="hover:underline">
                          진단 접수
                        </Link>
                      )}
                      {leftOf(s, "counsel") > 0 && (
                        <Link href="/my/interviews" className="hover:underline">
                          상담 예약
                        </Link>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle>결제 내역</SectionTitle>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[40rem] border-collapse">
            <thead>
              <tr>
                {["결제일", "상품", "학생", "수단", "금액"].map((h) => (
                  <th key={h} className={listTh}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payProducts.filter((p) => p.id === "PRD-0003" || p.id === "PRD-0010").map((p, i) => (
                <tr key={p.id}>
                  <td className={`${listTd} tabular-nums`}>{["2026-12-18 14:20", "2026-12-20 10:05"][i]}</td>
                  <td className={`${listTd} text-soft-ink`}>{p.name}</td>
                  <td className={listTd}>이서준</td>
                  <td className={listTd}>카드</td>
                  <td className={`${listTd} font-semibold tabular-nums text-soft-ink`}>{won(p.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </>
  );
}

/* ───────────── ② 상품 고르기 · 결제 ───────────── */

function Checkout({ first }: { first: PayKind | "all" }) {
  const router = useRouter();
  const [cat, setCat] = useState<PayKind | "all">(first);
  const [productId, setProductId] = useState("");
  const [campId, setCampId] = useState("");
  const [agree, setAgree] = useState(false);

  const who = pickedStudents();
  const groups = payKinds.filter((k) => cat === "all" || k.id === cat);
  const product = payProducts.find((p) => p.id === productId) ?? null;
  const camp = campProducts.find((c) => c.id === campId) ?? null;
  const each = product && sumPrice(product, camp);
  const total = each === null ? null : each * who.length;
  const amount = (p: PayProduct) => (p.price === null ? won(null) : `${won(p.price)} × ${who.length}명`);

  const choose = (id: string) => {
    setProductId(id);
    setCampId("");
    setAgree(false);
  };

  return (
    <>
      <StepBar
        steps={[
          { label: "학생 선택", href: to(), value: who.map((s) => s.name).join(" · ") },
          { label: "상품 고르기 · 결제", href: to("checkout") },
        ]}
        current={1}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div>
          <SectionTitle>상품 고르기</SectionTitle>
          <div role="tablist" aria-label="상품 종류" className="mb-3 flex flex-wrap gap-1.5">
            {[{ id: "all" as const, label: "전체" }, ...payKinds].map((k) => (
              <button
                key={k.id}
                type="button"
                role="tab"
                aria-selected={cat === k.id}
                onClick={() => {
                  setCat(k.id);
                  choose("");
                }}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  cat === k.id
                    ? "border-soft-primary bg-soft-primary text-white"
                    : "border-soft-line bg-white text-soft-muted hover:border-soft-primary"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className="space-y-5">
            {groups.map((g) => (
              <div key={g.id}>
                {cat === "all" && <h3 className="mb-2 text-[14px] font-bold text-soft-ink">{g.label}</h3>}
                <ul className={`${card} divide-y divide-slate-100 overflow-hidden`}>
                  {payProducts.filter((p) => p.kind === g.id).map((p) => {
                    const on = productId === p.id;
                    return (
                      <li key={p.id}>
                        <label
                          className={`flex cursor-pointer items-start gap-3.5 p-4 transition-colors sm:p-5 ${on ? "bg-soft-primary-soft" : "hover:bg-slate-50"}`}
                        >
                          <input
                            type="radio"
                            name="product"
                            checked={on}
                            onChange={() => choose(p.id)}
                            className="mt-1 h-4 w-4 accent-[#365eef]"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="text-[15px] font-bold text-soft-ink">{p.name}</span>
                              {p.priority && (
                                <span className="rounded-full bg-soft-primary-soft px-2 py-0.5 text-[12px] font-semibold text-soft-primary">
                                  캠프 우선 선발
                                </span>
                              )}
                            </span>
                            {(p.kind === "package" || p.kind === "camp") && (
                              <span className="mt-1 block text-[13px] text-soft-muted">{describe(p)}</span>
                            )}
                          </span>
                          <span
                            className={`shrink-0 text-[15px] tabular-nums ${p.price === null ? "text-soft-muted" : "font-bold text-soft-ink"}`}
                          >
                            {won(p.price)}
                          </span>
                        </label>
                        {on && p.campAdd && (
                          <fieldset className="border-t border-slate-100 px-4 py-4 sm:px-5">
                            <legend className="sr-only">캠프 추가</legend>
                            <p aria-hidden className="mb-1.5 text-[13px] font-bold text-soft-ink">
                              캠프 추가
                            </p>
                            {[null, ...campProducts].map((c) => (
                              <label key={c?.id ?? "none"} className="flex cursor-pointer items-start gap-3 py-2">
                                <input
                                  type="radio"
                                  name="camp"
                                  checked={campId === (c?.id ?? "")}
                                  onChange={() => {
                                    setCampId(c?.id ?? "");
                                    setAgree(false);
                                  }}
                                  className="mt-0.5 h-4 w-4 accent-[#365eef]"
                                />
                                <span className="min-w-0 flex-1 text-[14px] text-soft-ink">
                                  {c ? c.name : "추가 안 함"}
                                  {c && <span className="mt-0.5 block text-[13px] text-soft-muted">{describe(c)}</span>}
                                </span>
                                {c && (
                                  <span className={`shrink-0 text-[14px] tabular-nums ${c.price === null ? "text-soft-muted" : "font-semibold text-soft-ink"}`}>
                                    {c.price === null ? won(null) : `+ ${won(c.price)}`}
                                  </span>
                                )}
                              </label>
                            ))}
                          </fieldset>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <aside className="lg:sticky lg:top-[5rem] lg:self-start">
          <div className={card}>
            <p className="border-b border-soft-line px-5 py-4 text-[14px] font-bold text-soft-ink">결제 금액</p>
            <dl className="space-y-2.5 px-5 py-4 text-[13.5px]">
              <Row k="학생" v={who.map((s) => s.name).join(" · ")} />
              <Row k="상품" v={product?.name ?? "—"} />
              <Row k="상품 금액" v={product ? amount(product) : "—"} />
              {camp && (
                <>
                  <Row k="캠프" v={camp.name} />
                  <Row k="캠프 금액" v={amount(camp)} />
                </>
              )}
              <Row k="결제 수단" v="KG이니시스" />
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <dt className="font-semibold text-soft-ink">최종 결제금액</dt>
                <dd className="text-[17px] font-bold tabular-nums text-soft-ink">{total === null ? "—" : won(total)}</dd>
              </div>
            </dl>
            <div className="border-t border-slate-100 px-5 py-4">
              {product?.months && (
                <p className="mb-3 text-[13px] leading-[1.7] text-soft-ink">
                  {camp && "캠프를 뺀 이용권은 "}결제일부터 <b>{product.months}개월 안에</b> 사용해야 합니다.
                </p>
              )}
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#365eef]"
                />
                <span className="text-[12.5px] leading-[1.7] text-soft-muted">
                  <b className="text-soft-ink">(필수)</b> 결제 내용과{" "}
                  <Link href="/legal/refund" className="underline">
                    환불·청약철회 규정
                  </Link>
                  을 확인했습니다.
                </span>
              </label>
              <button
                type="button"
                disabled={total === null || !agree}
                className={`${primary} mt-4 w-full`}
                onClick={() => {
                  if (!product) return;
                  payFor(product, camp);
                  router.push(product.ticket > 0 && who.length === 1 ? enter("paid") : to("done"));
                }}
              >
                {!product ? "상품을 골라 주세요" : total === null ? "가격 미정" : `${won(total)} 결제하기`}
              </button>
            </div>
          </div>
          <Link href={to()} className={`${outline} mt-3 w-full`}>
            이전
          </Link>
        </aside>
      </div>
    </>
  );
}

/* ───────────── 결제 완료 ───────────── */

function Done() {
  const p = paidProduct();
  const added = paidCamp();
  const camp = p.camp ?? added?.camp;
  const who = pickedStudents();
  return (
    <section className={`${card} mx-auto max-w-[36rem] px-6 py-10 text-center`}>
      <h2 className="text-[22px] font-bold text-soft-ink">결제가 끝났습니다</h2>
      <dl className="mx-auto mt-6 max-w-[24rem] space-y-2.5 text-[14px]">
        <Row k="상품" v={`${kindLabel(p.kind)} · ${p.name}`} />
        <Row k="학생" v={who.map((s) => s.name).join(" · ")} />
        {added && <Row k="추가한 캠프" v={added.name} />}
        {camp && (
          <>
            <Row k="캠프 일정" v={campDates(camp)} />
            <Row k="캠프 장소" v={camp.place} />
          </>
        )}
        {partsOf(p).length > 0 && (
          <Row k={who.length > 1 ? "학생마다 받은 이용권" : "받은 이용권"} v={partsOf(p).join(" · ")} />
        )}
        {p.months && <Row k="이용 기한" v={`${dot(untilDate(TODAY, p.months))}까지`} />}
        <Row k="결제 금액" v={won((sumPrice(p, added) ?? 0) * who.length)} />
      </dl>
      <div className="mt-8 flex flex-wrap justify-center gap-2.5">
        <Link href={to()} className={outline}>
          남은 이용권 보기
        </Link>
        {p.ticket > 0 ? (
          who.map((s) => (
            <Link key={s.id} href={enter(s.id)} className={primary}>
              {s.name} 진단 접수
            </Link>
          ))
        ) : p.counsel > 0 ? (
          <Link href="/my/interviews" className={primary}>
            상담 예약
          </Link>
        ) : null}
      </div>
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-soft-muted">{k}</dt>
      <dd className="text-right font-semibold text-soft-ink">{v}</dd>
    </div>
  );
}
