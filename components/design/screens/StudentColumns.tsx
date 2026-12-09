"use client";

import Link from "next/link";
import { designLinks } from "@/lib/designScreens";
import { card, listTd, listTh } from "@/components/account/ui";
import DashFrame from "../DashFrame";

/**
 * 보호자 홈 · 학생 탭 — 학생 목록 칸 맞추기 (실제 주소 /my · /my/children) — 디자인 15(2026-12-09 사용자 요청).
 *
 * 두 목록이 같은 아이를 보여 주는데 칸 이름 · 순서 · 모양이 달라 헷갈렸고, 학생 탭에는 「진단하기」가 없었다.
 *
 * ── 맞춘 것(두 목록이 같이 쓰는 칸 · 같은 이름 · 같은 순서 · 같은 모양) ──
 *   이름(만 나이) · 학교 · 학년 · 접속코드 · … · 설문 · 상태(결과 날짜) · 진단(「진단하기」) · 관리(「상세」)
 * ── 다르게 둔 것(목록마다 하는 일) ──
 *   홈      진행을 보는 곳 — 분야 셋(언어·기호 · 수리·논리 · 자연·생태)을 칸마다. 고르기 · 응시권 없음
 *   학생 탭  관리하는 곳 — 고르기 · 생년월일 · 코드 복사 · 응시권 · 진행은 「분야 2/3」 한 칸으로 줄임
 * 「진단하기」는 접수한 진단이 있으면 파란 단추, 없으면 흰 단추(누르면 「진단을 먼저 접수해야 합니다」 창 — design8 학생으로 바로 진단하기와 같음).
 * 상태
 *   ""        학생 탭
 *   home      보호자 홈
 * 학생 · 날짜 · 코드는 예시다.
 */

const to = designLinks("student-columns");
const confirmHref = "/design15/my/confirm";
const nopayHref = "/design8/my/nopay";

type Field = "완료" | "응시 중" | "—";
type Kid = {
  id: string;
  name: string;
  age: number;
  birth: string;
  school: string;
  grade: string;
  code: string;
  tickets: number;
  fields: [Field, Field, Field];
  survey: string;
  phase: "최종제출" | "응시 중" | "접수 전";
  due?: string;
  diag: boolean;
};

const kids: Kid[] = [
  {
    id: "haneul",
    name: "김하늘",
    age: 10,
    birth: "2016.04.12",
    school: "새빛초등학교",
    grade: "3학년",
    code: "7RT4-A425",
    tickets: 0,
    fields: ["완료", "완료", "완료"],
    survey: "2/2",
    phase: "최종제출",
    due: "결과 12.16 이내",
    diag: true,
  },
  {
    id: "seojun",
    name: "이서준",
    age: 9,
    birth: "2017.09.03",
    school: "한빛초등학교",
    grade: "3학년",
    code: "K7PM-4XQ2",
    tickets: 1,
    fields: ["완료", "응시 중", "—"],
    survey: "1/2",
    phase: "응시 중",
    diag: true,
  },
  {
    id: "doyun",
    name: "박도윤",
    age: 8,
    birth: "2018.02.21",
    school: "한빛초등학교",
    grade: "2학년",
    code: "R3QW-8NB5",
    tickets: 0,
    fields: ["—", "—", "—"],
    survey: "0/2",
    phase: "접수 전",
    diag: false,
  },
];

const phaseTone = {
  최종제출: "text-emerald-700 bg-emerald-500",
  "응시 중": "text-soft-primary bg-soft-primary",
  "접수 전": "text-slate-500 bg-slate-400",
} as const;

const pill =
  "inline-flex items-center justify-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors";

/* ── 두 목록이 같이 쓰는 칸 ── */

function NameCell({ k }: { k: Kid }) {
  return (
    <td className={`${listTd} text-left`}>
      <span className="text-[14px] font-black text-soft-ink">{k.name}</span>
      <span className="mt-0.5 block text-[12px]">만 {k.age}세</span>
    </td>
  );
}
function SchoolCell({ k }: { k: Kid }) {
  return (
    <td className={`${listTd} text-left`}>
      {k.school}
      <span className="block text-[12px]">{k.grade}</span>
    </td>
  );
}
function CodeCell({ k, copy }: { k: Kid; copy?: boolean }) {
  return (
    <td className={listTd}>
      <span className="block font-black tracking-[0.06em] tabular-nums text-soft-ink">
        {k.code}
      </span>
      {copy && (
        <span className="mt-0.5 inline-block text-[12px] text-soft-primary underline">복사</span>
      )}
    </td>
  );
}
function SurveyCell({ k }: { k: Kid }) {
  const done = k.survey.startsWith("2");
  return (
    <td
      className={`${listTd} font-semibold tabular-nums ${done ? "text-emerald-700" : "text-soft-ink"}`}
    >
      {k.survey}
    </td>
  );
}
function PhaseCell({ k }: { k: Kid }) {
  const [text, dot] = phaseTone[k.phase].split(" ");
  return (
    <td className={listTd}>
      <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold ${text}`}>
        <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        {k.phase}
      </span>
      {k.due && (
        <span className="mt-0.5 block text-[12px] font-semibold text-soft-primary">{k.due}</span>
      )}
    </td>
  );
}
function DiagCell({ k }: { k: Kid }) {
  return (
    <td className={listTd}>
      <Link
        href={k.diag ? confirmHref : nopayHref}
        className={`${pill} ${
          k.diag
            ? "bg-soft-primary text-white hover:bg-soft-primary-dark"
            : "border border-soft-line bg-white text-soft-ink hover:bg-slate-50"
        }`}
      >
        진단하기
      </Link>
    </td>
  );
}
function ManageCell() {
  return (
    <td className={listTd}>
      <span className="font-semibold text-soft-primary">상세</span>
    </td>
  );
}

/* ── 보호자 홈 — 진행을 보는 곳 ── */

function HomeList() {
  const heads = [
    "이름",
    "학교 · 학년",
    "접속코드",
    "언어·기호",
    "수리·논리",
    "자연·생태",
    "설문",
    "상태",
    "진단",
    "관리",
  ];
  return (
    <>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-soft-line pb-6">
        <h1 className="text-[26px] font-bold tracking-tight text-soft-ink sm:text-[30px]">
          김지은님, 안녕하세요
        </h1>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex h-11 items-center rounded-full border border-soft-primary bg-white px-5 text-[14px] font-semibold text-soft-primary">
            ＋ 학생 개별 등록
          </span>
          <span className="inline-flex h-11 items-center rounded-full bg-soft-primary px-5 text-[14px] font-semibold text-white">
            ＋ 학생 일괄 등록
          </span>
        </div>
      </header>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="border-l-[3px] border-soft-primary pl-2.5 text-[17px] font-bold text-soft-ink">
          등록 학생 {kids.length}명
        </h2>
        <Link href={to()} className="text-[13px] font-semibold text-soft-primary hover:underline">
          학생 관리 →
        </Link>
      </div>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[900px] border-collapse">
          <caption className="sr-only">등록한 학생과 분야별 진행</caption>
          <thead>
            <tr>
              {heads.map((h) => (
                <th key={h} className={listTh}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kids.map((k) => (
              <tr key={k.id}>
                <NameCell k={k} />
                <SchoolCell k={k} />
                <CodeCell k={k} />
                {k.fields.map((f, i) => (
                  <td
                    key={i}
                    className={`${listTd} ${f === "완료" ? "text-soft-ink" : f === "응시 중" ? "font-semibold text-soft-primary" : "text-slate-400"}`}
                  >
                    {f}
                  </td>
                ))}
                <SurveyCell k={k} />
                <PhaseCell k={k} />
                <DiagCell k={k} />
                <ManageCell />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ── 학생 탭 — 관리하는 곳 ── */

function ChildrenList() {
  const heads = [
    "",
    "이름",
    "학교 · 학년",
    "생년월일",
    "접속코드",
    "응시권",
    "분야",
    "설문",
    "상태",
    "진단",
    "관리",
  ];
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-soft-line pb-6">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-soft-ink sm:text-[30px]">
            학생
          </h1>
          <p className="mt-1.5 text-[14px] text-soft-muted">
            등록 정보 · 코드 · 응시권을 관리합니다.
          </p>
        </div>
        <span className="inline-flex h-11 items-center rounded-full bg-soft-primary px-5 text-[14px] font-semibold text-white">
          ＋ 학생 등록
        </span>
      </header>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex h-10 w-56 items-center rounded-full border border-soft-line bg-white px-4 text-[13px] text-slate-400">
            이름 · 학교 검색
          </span>
          <span className="inline-flex h-10 items-center rounded-full border border-soft-line bg-white px-4 text-[13px] text-soft-ink">
            상태 전체 ▾
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[13px] text-soft-muted">
            총 {kids.length}명 · <b className="text-soft-primary">1명 선택</b>
          </span>
          <span className="inline-flex h-10 items-center rounded-full border border-soft-line bg-white px-4 text-[13px] font-semibold text-soft-ink">
            문자로 코드 보내기
          </span>
        </div>
      </div>

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[920px] border-collapse">
          <caption className="sr-only">등록한 학생 관리</caption>
          <thead>
            <tr>
              {heads.map((h, i) => (
                <th key={i} className={listTh}>
                  {h === "" ? (
                    <input type="checkbox" aria-label="모두 선택" className="size-4" />
                  ) : (
                    h
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kids.map((k, i) => {
              const done = k.fields.filter((f) => f === "완료").length;
              return (
                <tr key={k.id} className={i === 1 ? "bg-soft-primary/5" : undefined}>
                  <td className={listTd}>
                    <input
                      type="checkbox"
                      defaultChecked={i === 1}
                      aria-label={`${k.name} 선택`}
                      className="size-4"
                    />
                  </td>
                  <NameCell k={k} />
                  <SchoolCell k={k} />
                  <td className={`${listTd} tabular-nums`}>{k.birth}</td>
                  <CodeCell k={k} copy />
                  <td className={listTd}>
                    {k.tickets > 0 ? (
                      <span className="font-semibold text-soft-ink">{k.tickets}매</span>
                    ) : k.phase === "접수 전" ? (
                      <span className="font-semibold text-rose-600 underline">결제 필요</span>
                    ) : (
                      <span className="text-slate-400">0매</span>
                    )}
                  </td>
                  <td
                    className={`${listTd} tabular-nums ${done === 3 ? "text-soft-ink" : "text-soft-muted"}`}
                  >
                    {done}/3
                  </td>
                  <SurveyCell k={k} />
                  <PhaseCell k={k} />
                  <DiagCell k={k} />
                  <ManageCell />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function StudentColumns({ state }: { state: string }) {
  const kidsTab = state !== "home";
  return (
    <DashFrame who="parent" at={kidsTab ? "/my/children" : "/my"} unread={3} bellHref={to("home")}>
      <div className="mx-auto w-full max-w-[72rem]">
        {kidsTab ? <ChildrenList /> : <HomeList />}
      </div>
    </DashFrame>
  );
}
