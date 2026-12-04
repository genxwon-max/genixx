"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { designLinks } from "@/lib/designScreens";
import { formatCode } from "@/lib/roster";
import ConfirmDialog from "@/components/account/ConfirmDialog";
import { card, listTd, listTh } from "@/components/account/ui";
import { Head, btnGo, cardBox } from "@/components/student/self";
import DashFrame from "../DashFrame";

/**
 * 보호자 홈에서 학생으로 바로 진단하기 (실제 주소 /my → /student) — 디자인(2026-12-02, /design8).
 *
 * 지금은 보호자가 결제를 마쳐도 아이가 시험을 보려면 로그아웃하고 첫 화면의 「학생 접속코드로
 * 진단하기」에서 코드 여덟 자리와 생년월일을 다시 적어야 한다. 같은 기기에서 보호자가 아이를
 * 앉혀 놓고 시작하는 일이 많아, 홈의 학생 줄에서 **「진단하기」**를 누르면 확인 창 하나를 거쳐
 * 그 아이의 학생 화면이 바로 열리게 한다.
 *
 * ── 지키는 것 ──
 * · 보호자가 등록한 아이에게만 단추가 있다. 확인 창에서 「시험은 아이가 직접」을 한 번 더 말한다.
 * · 학생 화면 위에 「보호자가 연 화면」 띠를 두고, 거기서 언제든 보호자 화면으로 돌아온다.
 *   접속코드로 들어온 학생 화면과 같은 권한이다 — 결과 · 개인정보 화면은 열리지 않는다.
 * · 접수한 진단이 없는 아이는 「진단을 먼저 접수해야 합니다」 창에서 진단 접수(무료)로 보낸다. 빈 학생 화면만 보이면
 *   보호자는 무엇이 빠졌는지 모른다.
 *
 * 학생 · 진단 · 과목 카드의 값은 예시다.
 */

const to = designLinks("child-direct");

type Kid = {
  id: string;
  name: string;
  age: number;
  school: string;
  grade: string;
  code: string;
  /** 결제한 진단 — 없으면 바로 진단할 것이 없다 */
  diag?: string;
  subjects: [string, string, string];
  phase: string;
};

const haneul: Kid = {
  id: "haneul",
  name: "김하늘",
  age: 10,
  school: "새빛초등학교",
  grade: "초등 4학년",
  code: "K7PM4XQ2",
  diag: "2026 겨울 재능 진단 · 초등 4학년",
  subjects: ["미완료", "미완료", "미완료"],
  phase: "미응시",
};
const seojun: Kid = {
  id: "seojun",
  name: "이서준",
  age: 8,
  school: "한빛초등학교",
  grade: "초등 2학년",
  code: "R3QW8NB5",
  subjects: ["—", "—", "—"],
  phase: "접수 전",
};
const kids = [haneul, seojun];

const pill =
  "inline-flex items-center justify-center rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors";

/* ───────────────────────── 보호자 홈 ───────────────────────── */

export function ParentHomeTable({ back }: { back?: boolean }) {
  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-soft-ink sm:text-[30px]">
            김지은님, 안녕하세요
          </h1>
          <p className="mt-2 text-[14px] text-soft-muted">
            아이 줄의 「진단하기」를 누르면 접속코드를 적지 않고 그 아이의 시험 화면으로 들어갑니다.
          </p>
        </div>
        {/* 학생 추가 — 한 명씩 · 여러 명을 명단으로. 실제 화면(/my/children/new · /bulk)으로 간다 */}
        <div className="flex flex-wrap gap-2">
          <Link
            href="/my/children/bulk"
            className="inline-flex h-11 items-center rounded-full border border-soft-line bg-white px-5 text-[14px] font-semibold text-soft-ink transition-colors hover:bg-slate-50"
          >
            학생 일괄 등록
          </Link>
          <Link
            href="/my/children/new"
            className="inline-flex h-11 items-center rounded-full bg-soft-primary px-5 text-[14px] font-semibold text-white transition-colors hover:bg-soft-primary-dark"
          >
            ＋ 학생 등록
          </Link>
        </div>
      </header>

      {back && (
        <p
          role="status"
          className="mb-4 rounded-[12px] border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[14px] font-semibold text-emerald-700"
        >
          김하늘 학생 화면을 닫고 보호자 화면으로 돌아왔습니다.
        </p>
      )}

      <h2 className="mb-3 text-[17px] font-bold text-soft-ink">등록 학생 {kids.length}명</h2>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[820px] border-collapse">
          <caption className="sr-only">등록한 학생과 과목별 진행 상황</caption>
          <thead>
            <tr>
              <th className={listTh}>이름</th>
              <th className={listTh}>학교 · 학년</th>
              <th className={listTh}>접속코드</th>
              <th className={listTh}>국어</th>
              <th className={listTh}>수학</th>
              <th className={listTh}>과학</th>
              <th className={listTh}>상태</th>
              <th className={listTh}>진단</th>
              <th className={listTh}>관리</th>
            </tr>
          </thead>
          <tbody>
            {kids.map((k) => (
              <tr key={k.id}>
                <td className={`${listTd} text-left`}>
                  <span className="text-[14px] font-black text-soft-ink">{k.name}</span>
                  <span className="mt-0.5 block text-[12px]">만 {k.age}세</span>
                </td>
                <td className={`${listTd} text-left`}>
                  {k.school}
                  <span className="block text-[12px]">{k.grade}</span>
                </td>
                <td
                  className={`${listTd} font-semibold tracking-[0.06em] tabular-nums text-soft-ink`}
                >
                  {formatCode(k.code)}
                </td>
                {k.subjects.map((s, i) => (
                  <td key={i} className={`${listTd} text-slate-400`}>
                    {s}
                  </td>
                ))}
                <td className={`${listTd} font-semibold text-slate-500`}>{k.phase}</td>
                {/* 새 칸 — 이 아이의 학생 화면을 바로 연다. 접수한 진단이 없으면 진단 접수로 안내한다 */}
                <td className={listTd}>
                  <Link
                    href={to(k.diag ? "confirm" : "nopay")}
                    className={`${pill} ${
                      k.diag
                        ? "bg-soft-primary text-white hover:bg-soft-primary-dark"
                        : "border border-soft-line bg-white text-soft-ink hover:bg-slate-50"
                    }`}
                  >
                    진단하기
                  </Link>
                </td>
                <td className={listTd}>
                  <span className="font-semibold text-soft-primary">상세</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ───────────────────────── 학생 화면(보호자가 연) ───────────────────────── */

const cards = [
  { name: "국어", count: 20, minutes: 40 },
  { name: "수학", count: 20, minutes: 40 },
  { name: "과학", count: 20, minutes: 40 },
];

function StudentView() {
  return (
    <>
      {/* 보호자가 연 화면 — 누구의 화면인지, 어떻게 돌아가는지를 늘 위에 둔다 */}
      <div
        role="note"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-200 bg-amber-50 px-5 py-3.5"
      >
        <p className="text-[14px] leading-[1.7] text-amber-900">
          <b>보호자 김지은님</b>이 연 <b>김하늘</b> 학생 화면입니다. 시험은 아이가 직접 풀게 해
          주세요.
        </p>
        <Link
          href={to("back")}
          className={`${pill} border border-amber-300 bg-white text-amber-900 hover:bg-amber-100`}
        >
          보호자 화면으로
        </Link>
      </div>

      <Head
        title="김하늘님, 안녕하세요"
        lead="보호자가 결제한 진단이 올라와 있습니다. 과목마다 따로 봅니다."
      />

      <section className="mt-7">
        <h2 className="mb-3 text-[17px] font-bold text-soft-ink">응시 중인 진단</h2>
        <div className={`${cardBox} p-6`}>
          <p className="text-[16px] font-bold text-soft-ink">{haneul.diag}</p>
          <p className="mt-1 text-[13px] text-soft-muted">접수 2026-12-02 · 응시 기간 12-31까지</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {cards.map((c) => (
              <div key={c.name} className="rounded-[12px] border border-soft-line p-5">
                <p className="text-[15px] font-bold text-soft-ink">{c.name}</p>
                <p className="mt-1 text-[13px] tabular-nums text-soft-muted">
                  {c.count}문항 · {c.minutes}분
                </p>
                <span className={`${btnGo} mt-4 w-full`}>진단 시작</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12.5px] text-soft-muted">
            시험은 새 창에서 열립니다. 창이 열리지 않으면 브라우저의 팝업 차단을 풀어 주세요.
          </p>
        </div>
      </section>
    </>
  );
}

/* ───────────────────────── 화면 ───────────────────────── */

export default function ChildDirect({ state }: { state: string }) {
  const router = useRouter();

  if (state === "student") {
    return (
      <DashFrame
        who="student"
        person={{ name: haneul.name, chip: { k: "학년", v: haneul.grade } }}
        at="/student"
        unread={0}
        bellHref={to("student")}
      >
        <div className="mx-auto w-full max-w-[60rem]">
          <StudentView />
        </div>
      </DashFrame>
    );
  }

  return (
    <DashFrame who="parent" at="/my" unread={0} bellHref={to()}>
      <div className="mx-auto w-full max-w-[64rem]">
        <ParentHomeTable back={state === "back"} />
      </div>

      {state === "confirm" && (
        <ConfirmDialog
          title={`${haneul.name} 학생으로 진단할까요?`}
          confirmLabel="학생 화면 열기"
          cancelLabel="취소"
          body={
            <>
              접속코드와 생년월일을 적지 않고 <b className="text-soft-ink">{haneul.name}</b> 학생
              화면이 이 창에서 열립니다.
              <ul className="mt-2 list-disc pl-5 text-soft-ink">
                <li>시험은 아이가 직접 풀어야 결과가 맞게 나옵니다.</li>
                <li>학생 화면 위 「보호자 화면으로」를 누르면 언제든 돌아옵니다.</li>
                <li>학생 화면에서는 결과와 개인정보를 볼 수 없습니다.</li>
              </ul>
            </>
          }
          onCancel={() => router.push(to())}
          onConfirm={() => router.push(to("student"))}
        />
      )}

      {state === "nopay" && (
        <ConfirmDialog
          title="진단을 먼저 접수해야 합니다"
          confirmLabel="진단 접수하러 가기"
          cancelLabel="닫기"
          body={
            <>
              <b className="text-soft-ink">{seojun.name}</b> 학생은 아직 접수한 진단이 없어 볼 시험이
              없습니다. 진단 접수에서 무료 진단을 접수하면 바로 시작할 수 있습니다.
            </>
          }
          onCancel={() => router.push(to())}
          onConfirm={() => router.push("/design8/student/apply/free")}
        />
      )}
    </DashFrame>
  );
}

