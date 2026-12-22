"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CatalogRound } from "@/lib/catalogRounds";
import { designLinks, via2 } from "@/lib/designScreens";
import ConfirmDialog from "@/components/account/ConfirmDialog";
import { applyAction } from "@/components/exam/ApplyFlow";
import { CatalogView } from "@/components/exam/ExamCatalog";
import { Head } from "@/components/student/self";
import DashFrame, { dashPeople } from "../DashFrame";
import { TODAY, applyWith, leftOf, lotsOf, paidCamp, paidProduct, pickStudents, students } from "./payPeople";
import { describe, dot, sumPrice, untilDate, won } from "./shopItems";
import { flowRound } from "./studentFlow";

/**
 * 진단 접수 · 결제하고 들어온 학생 화면 (실제 주소 /student/apply) — 디자인 20(2026-12-22 요청).
 *
 * 보호자가 결제를 마치거나 「진단 접수」를 누르면 창을 띄우지 않고 그 학생으로 들어와 이 목록을 연다.
 * 진단 값은 응시권을 살 때 냈으므로 응시료 칸에는 금액 대신 「응시권 1회」를 적는다.
 */

const rounds: CatalogRound[] = [
  { ...flowRound("2027-1"), availability: "open", opensOn: "2026-12-15", closesOn: "2027-01-31" },
  { ...flowRound("2026-4"), availability: "ended" },
  flowRound("2026-3"),
  flowRound("2026-2"),
  flowRound("2026-1"),
];

const toPay = designLinks("pay-products");

export default function StudentTicketApply({ state }: { state: string }) {
  const router = useRouter();
  const student = students.find((s) => s.id === state) ?? students[0];
  const paid = state === "paid" ? paidProduct() : null;
  const camp = paid && paidCamp();
  const [used, setUsed] = useState(student.used);
  const [left, setLeft] = useState(leftOf(student, "ticket"));
  const soon = lotsOf(student, "ticket")[0];
  const [asking, setAsking] = useState<CatalogRound | null>(null);

  return (
    <DashFrame
      who="student"
      person={{ name: student.name, chip: { k: "학년", v: student.grade } }}
      at="/student/apply"
      unread={0}
      bellHref={via2("/design/student/alerts")}
    >
      <div
        role="note"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-200 bg-amber-50 px-5 py-3.5"
      >
        <p className="text-[14px] leading-[1.7] text-amber-900">
          <b>보호자 {dashPeople.parent.name}님</b>이 연 <b>{student.name}</b> 학생 화면입니다.
        </p>
        <Link
          href={toPay()}
          className="inline-flex items-center rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-[13px] font-semibold text-amber-900 hover:bg-amber-100"
        >
          보호자 화면으로
        </Link>
      </div>

      {paid && (
        <p role="status" className="mb-6 rounded-[12px] border border-soft-line bg-white px-5 py-3.5 text-[14px] text-soft-ink">
          <b>결제가 끝났습니다.</b> {describe(paid)}
          {camp && ` + ${camp.name}`} · {won(sumPrice(paid, camp))}
          {paid.months && ` · ${camp ? "이용권은 " : ""}${dot(untilDate(TODAY, paid.months))}까지 사용`}
        </p>
      )}

      <Head
        title="진단 접수"
        right={
          <span className="text-[14px] text-soft-muted">
            남은 응시권 <b className="text-[18px] tabular-nums text-soft-primary">{left}회</b>
            {soon && <span className="ml-2 text-[13px]">{soon.count}회는 {dot(soon.until)}까지</span>}
          </span>
        }
      />

      <CatalogView
        rounds={rounds}
        skin="dash"
        mine={student.track}
        gradeChips
        feeText={() => "응시권 1회"}
        actionOf={(round, track) => {
          const action = applyAction(round, track, { owned: left, used }, false);
          if (action.kind === "done") return { ...action, href: via2(action.href) };
          return action.kind === "apply" && track !== student.track
            ? { kind: "blocked", label: "다른 학년 진단" }
            : action;
        }}
        onApply={(round) => setAsking(round)}
      />

      {asking &&
        (left > 0 ? (
          <ConfirmDialog
            title="접수할까요?"
            body={`응시권 1회를 씁니다. 남은 응시권 ${left}회 → ${left - 1}회`}
            confirmLabel="접수하기"
            cancelLabel="취소"
            onCancel={() => setAsking(null)}
            onConfirm={() => {
              applyWith(student, asking.id);
              setUsed(student.used);
              setLeft(leftOf(student, "ticket"));
              setAsking(null);
            }}
          />
        ) : (
          <ConfirmDialog
            title="응시권이 없습니다"
            body="응시권을 결제하면 접수할 수 있습니다."
            confirmLabel="결제하러 가기"
            cancelLabel="닫기"
            onCancel={() => setAsking(null)}
            onConfirm={() => {
              pickStudents([student.id]);
              router.push(toPay("checkout/ticket"));
            }}
          />
        ))}
    </DashFrame>
  );
}
