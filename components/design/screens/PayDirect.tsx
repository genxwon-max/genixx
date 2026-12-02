"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { examDiscounted, examFee } from "@/lib/catalogRounds";
import { designLinks } from "@/lib/designScreens";
import { dotDate, evalName, trackOf } from "@/lib/examCatalog";
import { orderMethods, orderWon, type OrderMethod } from "@/lib/orderStore";
import SectionTitle from "@/components/exam/SectionTitle";
import { StepBar } from "@/components/account/StepFlow";
import { card } from "@/components/account/ui";
import DashFrame from "../DashFrame";
import { flowRound, flowStudent } from "./studentFlow";

/**
 * 결제 · 학생 선택 건너뛰기 (실제 주소 /my/payments/checkout?students=…) — 디자인(2026-12-02, /design8).
 *
 * 보호자 홈에서 「진단하기」로 연 학생 화면 → 진단 접수에서 유료 진단의 「접수하기」 → 「결제가 필요한
 * 진단입니다」 → 「결제하러 가기」로 들어온다. 누구 몫인지는 이미 정해졌으므로 ① 학생 선택을 건너뛰고
 * ② 상품 · 결제부터 선다. 단계 표시의 ①은 끝난 걸음으로 그 학생 이름을 달고, 바꾸려면 ①을 누른다.
 * 고른 진단도 미리 골라 둔다 — 접수하기를 누른 그 진단이다.
 *
 * 결제를 마치면 그 진단에 바로 접수되고, 「진단하러 가기」로 보호자가 연 학생 화면에 돌아간다.
 * ⚠ 시안이다. 결제창은 열리지 않는다.
 */

const to = designLinks("pay-direct");

const round = flowRound("2026-4");
const track = flowStudent.track;
const name = evalName(round.id, track, round.label);
const fee = examFee(round);
const methods: OrderMethod[] = ["card", "kakao", "naver", "transfer"];

export default function PayDirect({ state }: { state: string }) {
  const router = useRouter();
  const [method, setMethod] = useState<OrderMethod>("card");
  const [agree, setAgree] = useState(false);
  const done = state === "done";

  const steps = [
    { label: "학생 선택", href: "/design8/my", value: flowStudent.name },
    { label: "상품 고르기 · 결제", href: to() },
  ];

  return (
    <DashFrame who="parent" at="/my/payments" unread={0} bellHref={to()}>
      <div className="mx-auto w-full max-w-[64rem]">
        <header className="mb-6 border-b border-soft-line">
          <h1 className="pb-3 text-[24px] font-bold tracking-tight text-soft-ink">결제</h1>
        </header>

        {done ? (
          <section className={`${card} mx-auto max-w-[36rem] px-6 py-10 text-center`}>
            <p className="text-[13px] font-semibold text-emerald-600">결제 완료 · 접수 완료</p>
            <h2 className="mt-2 text-[22px] font-bold text-soft-ink">
              {flowStudent.name} 학생의 진단이 접수되었습니다
            </h2>
            <dl className="mx-auto mt-6 max-w-[24rem] space-y-2 text-left text-[14px]">
              <Row k="진단" v={`${name} · ${trackOf(track).short}`} />
              <Row k="학생" v={flowStudent.name} />
              <Row k="결제 금액" v={orderWon(fee)} />
              <Row k="결제 수단" v={orderMethods.card} />
            </dl>
            <div className="mt-8 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/design8/my"
                className="inline-flex h-11 items-center rounded-full border border-soft-line bg-white px-5 text-[14px] font-semibold text-soft-ink hover:bg-slate-50"
              >
                보호자 홈으로
              </Link>
              <Link
                href="/design8/my/student"
                className="inline-flex h-11 items-center rounded-full bg-soft-primary px-5 text-[14px] font-semibold text-white hover:bg-soft-primary-dark"
              >
                {flowStudent.name} 학생으로 진단하러 가기
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* ① 학생 선택은 건너뛴다 — 끝난 걸음으로 그 학생 이름을 단다 */}
            <StepBar steps={steps} current={1} />

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-soft-line bg-white px-5 py-3 text-[13.5px]">
              <span className="text-soft-muted">
                <b className="text-soft-ink">{flowStudent.name}</b> 학생 몫을 결제합니다. 진단 접수 화면에서
                고른 진단입니다.
              </span>
              <Link href="/design8/my" className="font-semibold text-soft-muted hover:text-soft-ink">
                학생 바꾸기
              </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
              <div>
                <section>
                  <SectionTitle>상품</SectionTitle>
                  <div className={`${card} flex items-start gap-3.5 bg-soft-primary-soft p-5`}>
                    <input type="radio" checked readOnly className="mt-1 h-4 w-4 accent-[#365eef]" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-[15px] font-bold text-soft-ink">{name}</span>
                        <span className="rounded-full border border-soft-line bg-white px-2 py-0.5 text-[11.5px] font-semibold text-soft-muted">
                          {trackOf(track).short}
                        </span>
                        <span className="text-[12px] font-semibold text-soft-primary">접수 중</span>
                      </span>
                      <span className="mt-1.5 block text-[12.5px] text-soft-muted">
                        접수 {dotDate(round.opensOn)} – {dotDate(round.closesOn)} ·{" "}
                        {round.subjects.map((s) => s.name).join(" · ")}
                      </span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      {examDiscounted(round) && (
                        <span className="block text-[12px] text-slate-400 line-through">
                          {orderWon(round.price)}
                        </span>
                      )}
                      <span className="text-[14px] font-bold text-soft-ink">{orderWon(fee)}</span>
                    </span>
                  </div>
                </section>

                <section className="mt-8">
                  <SectionTitle>결제 수단</SectionTitle>
                  <div className="grid gap-2 sm:grid-cols-4">
                    {methods.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={`rounded-[12px] border px-3 py-3.5 text-[13.5px] font-semibold transition-colors ${
                          method === m
                            ? "border-soft-primary bg-soft-primary-soft text-soft-ink"
                            : "border-soft-line bg-white text-soft-muted hover:border-soft-primary"
                        }`}
                      >
                        {orderMethods[m]}
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              <aside className="lg:self-start">
                <div className={card}>
                  <p className="border-b border-soft-line px-5 py-4 text-[14px] font-bold text-soft-ink">
                    결제 금액
                  </p>
                  <dl className="space-y-2.5 px-5 py-4 text-[13.5px]">
                    <Row k="상품" v={name} />
                    <Row k="학생" v={flowStudent.name} />
                    <Row k="금액" v={`${orderWon(fee)} × 1명`} />
                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <dt className="font-semibold text-soft-ink">최종 결제금액</dt>
                      <dd className="text-[17px] font-bold tabular-nums text-soft-ink">{orderWon(fee)}</dd>
                    </div>
                  </dl>
                  <div className="border-t border-slate-100 px-5 py-4">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={agree}
                        onChange={(e) => setAgree(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#365eef]"
                      />
                      <span className="text-[12.5px] leading-[1.7] text-soft-muted">
                        <b className="text-soft-ink">(필수)</b> 결제 내용과 환불·청약철회 규정을 확인했습니다.
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled={!agree}
                      onClick={() => router.push(to("done"))}
                      className="mt-4 flex h-[3.25rem] w-full items-center justify-center rounded-full bg-soft-primary text-[16px] font-semibold text-white transition-colors hover:bg-soft-primary-dark disabled:cursor-not-allowed disabled:bg-soft-line"
                    >
                      {orderWon(fee)} 결제하기
                    </button>
                    <p className="mt-2.5 text-[11.5px] leading-[1.7] text-soft-muted">
                      결제와 동시에 접수됩니다. 응시 시작 전에는 전액 환불됩니다.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </DashFrame>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-soft-muted">{k}</dt>
      <dd className="text-right font-semibold text-soft-ink">{v}</dd>
    </div>
  );
}
