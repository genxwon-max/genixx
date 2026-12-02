"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ageFromBirth } from "@/lib/account";
import {
  OBSERVATION_MAX,
  genders,
  interestAreas,
  learningKinds,
  schoolLevels,
} from "@/lib/childOptions";
import { designLinks } from "@/lib/designScreens";
import { formatCode } from "@/lib/roster";
import AddressField, { type AddressValue } from "@/components/account/AddressField";
import Chips, { flip } from "@/components/account/Chips";
import ConfirmDialog from "@/components/account/ConfirmDialog";
import {
  btnGhost,
  btnPrimary,
  card,
  cardPad,
  DefTable,
  field as input,
  labelText as fieldLabel,
  listTd,
  listTh,
} from "@/components/account/ui";
import { Button } from "@/components/ui/button";
import DashFrame from "../DashFrame";

/**
 * 학생 상세 · 수정 · 삭제 (실제 주소 /my/children/[id]) — 디자인(2026-12-02, /design8).
 *
 * 보호자가 「학생」 탭에서 아이를 눌러 들어오는 상세에 **수정**과 **삭제**를 단다. 지금까지는
 * 등록할 때 적은 값을 고칠 길이 없었고, 잘못 올린 아이를 지울 길도 없었다.
 *
 * ── 수정 ──
 * 등록 화면(ChildNew)과 같은 칸 · 같은 검사 규칙을 쓴다. 필수 다섯(이름 · 생년월일 · 학교급 ·
 * 학년 · 아이 휴대전화)과 선택 정보. 접속코드는 고치는 칸이 아니다 — 바꾸려면 「코드 재발급」.
 *
 * ── 삭제 ──
 * 아직 응시한 적 없는 아이만 여기서 바로 지운다. 지우면 등록 정보 · 접속코드 · 남은 응시권이
 * 함께 사라지고 되돌릴 수 없다. 응시 기록이나 결과가 있는 아이는 「자료 파기 요청」으로 보낸다 —
 * 답안 · 설문 · 결과지를 지우는 일은 관리자가 파기 큐에서 실행하고 결과를 알려 주는 길이 이미
 * 있다(lib/privacyStore.ts). 보호자 화면에서 그 길을 건너뛰게 두지 않는다.
 *
 * 실제 상세(ChildDetail)는 저장소를 읽는다. 여기는 예시 아이 둘(기록 없는 김하늘 · 결과가 있는
 * 이서준)로 다시 세운 사본이다.
 */

const to = designLinks("child-manage");

type Kid = {
  name: string;
  birth: string;
  code: string;
  level: string;
  grade: string;
  phone: string;
  school: string;
  gender: string;
  address: AddressValue;
  interests: string[];
  learning: string[];
  learningNote: string;
  observation: string;
  createdAt: string;
  tickets: number;
  /** 접수한 진단 — 비어 있으면 응시 기록이 없다 */
  exams: { name: string; phase: string; result: string }[];
};

const haneul: Kid = {
  name: "김하늘",
  birth: "20160312",
  code: "K7PM4XQ2",
  level: "초등",
  grade: "4",
  phone: "01012345678",
  school: "목동초등학교",
  gender: "여자",
  address: {
    zonecode: "07995",
    address: "서울 양천구 목동동로 233",
    detail: "101동 1203호",
    sido: "서울",
    sigungu: "양천구",
  },
  interests: ["수학·논리", "과학·자연 탐구"],
  learning: ["방과후 프로그램"],
  learningNote: "",
  observation: "궁금한 게 생기면 답을 찾을 때까지 계속 물어봐요.",
  createdAt: "2026.11.28",
  tickets: 1,
  exams: [],
};

const seojun: Kid = {
  ...haneul,
  name: "이서준",
  birth: "20150925",
  code: "R4HT8WNB",
  grade: "5",
  phone: "",
  gender: "남자",
  interests: ["코딩·디지털"],
  learning: [],
  observation: "",
  createdAt: "2026.09.04",
  tickets: 0,
  exams: [{ name: "2026 3분기 초5 진단", phase: "결과 발행", result: "결과 보기" }],
};

/** 수정 · 입력 오류 — 이름을 지우고 학년을 비우고 번호를 덜 적은 모습 */
const broken: Kid = { ...haneul, name: "", grade: "", phone: "0101234" };

const birthText = (b: string) =>
  b.length === 8 ? `${b.slice(0, 4)}.${b.slice(4, 6)}.${b.slice(6)}` : b;

function phoneText(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return p;
}

/* ───────────────────────── 상세 ───────────────────────── */

/* DefTable(components/account/ui.tsx)과 같은 칸 모양 — 이름 · 접속코드 줄을 반으로 나눌 때 쓴다 */
const defDt =
  "border-b border-slate-100 bg-slate-50 px-4.5 py-3.5 font-semibold text-soft-muted";
const defDd = "border-b border-slate-100 px-4.5 py-3.5 leading-[1.7] text-soft-ink sm:border-l";

/** 접속코드 복사 — 아이에게 코드를 보낼 때 옮겨 적지 않게 */
function CopyButton({ code }: { code: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatCode(code));
      setState("done");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2000);
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex h-8 items-center rounded-full border border-soft-line bg-white px-3.5 text-[12.5px] font-semibold text-soft-ink transition-colors hover:bg-slate-50"
    >
      {state === "done" ? "복사했습니다" : state === "failed" ? "직접 적어 주세요" : "복사"}
    </button>
  );
}

function Detail({ kid, saved, base }: { kid: Kid; saved?: boolean; base: "" | "record" }) {
  const age = ageFromBirth(kid.birth);
  const p = (s: string) => to(base ? `${base}${s ? `/${s}` : ""}` : s);
  const listed = (v: string[]) => (v.length ? v.join(" · ") : null);

  /* 이름은 접속코드와 한 줄에 따로 세운다 */
  const basics = [
    { k: "생년월일", v: `${birthText(kid.birth)} (만 ${age ?? "—"}세)` },
    { k: "학교", v: kid.school },
    { k: "학년", v: `${kid.level} ${kid.grade}학년` },
    { k: "아이 휴대전화", v: kid.phone ? phoneText(kid.phone) : "없음" },
    { k: "등록일", v: kid.createdAt },
    { k: "등록한 사람", v: "김지은" },
  ].flatMap((r) => (r.v ? [{ k: r.k, v: r.v }] : []));

  const extras = [
    { k: "성별", v: kid.gender },
    {
      k: "거주지 주소",
      v: kid.address.address
        ? `(${kid.address.zonecode}) ${kid.address.address} ${kid.address.detail}`
        : "",
    },
    { k: "관심 분야", v: listed(kid.interests) },
    { k: "학습 경험", v: listed(kid.learning) ?? kid.learningNote },
    { k: "보호자가 관찰한 특성", v: kid.observation },
  ].flatMap((r) => (r.v ? [{ k: r.k, v: r.v }] : []));

  return (
    <>
      <header className="mb-7">
        <Link
          href={to("list")}
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-soft-muted hover:text-soft-ink"
        >
          ← 학생 목록으로
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-soft-ink sm:text-[30px]">
            {kid.name} 학생
          </h1>
          {/* 수정 · 삭제 — 이 아이 한 명에 대한 일이라 이름 옆에 둔다 */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={p("edit")} />}
              className="rounded-full text-[13px] font-semibold"
            >
              정보 수정
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={p("delete")} />}
              className="rounded-full border-rose-200 text-[13px] font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              학생 삭제
            </Button>
          </div>
        </div>
      </header>

      {saved && (
        <p
          role="status"
          className="mb-4 rounded-[12px] border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[14px] font-semibold text-emerald-700"
        >
          학생 정보를 저장했습니다.
        </p>
      )}

      {/* 등록할 때 받아 둔 값 — 수정 단추가 고치는 것이 이것이라 맨 위에 둔다.
          첫 줄은 반으로 나눠 왼쪽에 이름, 오른쪽에 접속코드와 복사 단추 */}
      <section className={`${card} overflow-hidden`}>
        <p className="px-6 pt-6 text-[15px] font-black text-soft-ink">학생 정보</p>
        <div className="mt-3 grid text-[13.5px] sm:grid-cols-2">
          <dl className="grid grid-cols-1 sm:grid-cols-[150px_1fr]">
            <dt className={defDt}>이름</dt>
            <dd className={`${defDd} font-semibold`}>{kid.name}</dd>
          </dl>
          <dl className="grid grid-cols-1 sm:grid-cols-[110px_1fr]">
            <dt className={`${defDt} sm:border-l sm:border-slate-100`}>접속코드</dt>
            <dd className={`${defDd} flex flex-wrap items-center gap-2.5`}>
              <span className="font-bold tracking-[0.06em] tabular-nums">{formatCode(kid.code)}</span>
              <CopyButton code={kid.code} />
            </dd>
          </dl>
        </div>
        <DefTable rows={basics} />
      </section>

      {extras.length > 0 && (
        <section className={`${card} mt-4 overflow-hidden`}>
          <p className="px-6 pt-6 text-[15px] font-black text-soft-ink">결과 해석에 쓰는 정보</p>
          <div className="mt-3">
            <DefTable rows={extras} />
          </div>
        </section>
      )}

      <section className={`${card} mt-4 p-6`}>
        <p className="text-[13px] font-semibold text-soft-muted">응시권</p>
        <p className="mt-1.5 text-[15px] text-soft-ink">
          남은 <b className="tabular-nums">{kid.tickets}</b>매 · 지금까지 {kid.exams.length}회 접수
        </p>
      </section>

      <section className={`${card} mt-4 overflow-hidden`}>
        <p className="px-6 pt-6 text-[15px] font-black text-soft-ink">진단 진행 상황</p>
        <table className="mt-3 w-full border-collapse">
          <thead>
            <tr>
              <th className={`${listTh} pl-6 text-left`}>진단</th>
              <th className={listTh}>상태</th>
              <th className={`${listTh} pr-6`}>결과</th>
            </tr>
          </thead>
          <tbody>
            {kid.exams.length === 0 ? (
              <tr>
                <td colSpan={3} className={`${listTd} py-10`}>
                  아직 접수한 진단이 없습니다
                </td>
              </tr>
            ) : (
              kid.exams.map((e) => (
                <tr key={e.name}>
                  <td className={`${listTd} pl-6 text-left font-bold text-soft-ink`}>{e.name}</td>
                  <td className={`${listTd} font-semibold text-emerald-600`}>{e.phase}</td>
                  <td className={`${listTd} pr-6 font-semibold text-soft-primary`}>{e.result}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </>
  );
}

/* ───────────────────────── 수정 ───────────────────────── */

const textarea = `${input.replace("h-[3.25rem]", "")} min-h-[7.5rem] py-3 leading-relaxed`;
const inputBad = (on: boolean) =>
  on ? input.replace("border-soft-line", "border-[#e5484d]") : input;

/**
 * 등록 화면(ChildNew)과 같은 칸 · 같은 검사. 다른 점은 셋 — 값이 채워진 채로 열리고, 단추가
 * 「저장」 · 「취소」이며, 생년월일 칸 아래에 바꾸면 무엇이 달라지는지 적는다.
 */
function Edit({ kid, tried: triedAtStart }: { kid: Kid; tried: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: kid.name,
    birth: kid.birth,
    hasPhone: kid.phone ? "yes" : "no",
    phone: kid.phone,
    level: kid.level,
    grade: kid.grade,
    gender: kid.gender,
    observation: kid.observation,
    school: kid.school,
    learningNote: kid.learningNote,
  });
  const [address, setAddress] = useState<AddressValue>(kid.address);
  const [interests, setInterests] = useState(kid.interests);
  const [learning, setLearning] = useState(kid.learning);
  const [tried, setTried] = useState(triedAtStart);

  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));
  const digits = form.birth.replace(/\D/g, "");
  const age = ageFromBirth(digits);
  const level = schoolLevels.find((l) => l.id === form.level);
  const nameOk = form.name.trim().length > 0;
  const birthOk = digits.length === 8 && age !== null;
  const gradeOk = !!level && form.grade !== "";
  const phoneDigits = form.phone.replace(/\D/g, "");
  const phoneOk =
    form.hasPhone === "no" || (phoneDigits.length >= 10 && phoneDigits.length <= 11);
  const ready = nameOk && birthOk && gradeOk && phoneOk;

  const problem = !nameOk
    ? "이름을 적어 주세요."
    : !birthOk
      ? "생년월일을 8자리로 정확히 입력해 주세요."
      : !level
        ? "학교급을 골라 주세요."
        : !gradeOk
          ? "학년을 골라 주세요."
          : "아이 휴대전화 번호를 정확히 입력해 주세요. 없으면 「없음」을 골라 주세요.";

  const save = () => {
    setTried(true);
    if (ready) router.push(to("saved"));
  };

  return (
    <>
      <header className="mb-7">
        <Link
          href={to()}
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-soft-muted hover:text-soft-ink"
        >
          ← 학생 상세로
        </Link>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-soft-ink sm:text-[30px]">
          학생 정보 수정
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-soft-muted">
          바꿀 칸만 고치고 저장하세요. 접속코드는 그대로입니다.
        </p>
      </header>

      <section className={`${card} ${cardPad}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-bold text-soft-ink">필수 정보</h2>
          <p className="text-[13px] text-soft-muted">다섯 가지 모두 입력해 주세요.</p>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="e-name" className={fieldLabel}>
              이름 <span className="text-rose-600">*</span>
            </label>
            <input
              id="e-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="예) 김하늘"
              aria-invalid={tried && !nameOk}
              className={`mt-2 ${inputBad(tried && !nameOk)}`}
            />
          </div>

          <div>
            <label htmlFor="e-birth" className={fieldLabel}>
              생년월일 <span className="text-rose-600">*</span>{" "}
              <span className="font-normal text-soft-muted">(8자리)</span>
            </label>
            <input
              id="e-birth"
              inputMode="numeric"
              value={form.birth}
              onChange={(e) => set("birth", e.target.value.replace(/\D/g, "").slice(0, 8))}
              placeholder="20150312"
              aria-invalid={tried && !birthOk}
              className={`mt-2 tabular-nums ${inputBad(tried && !birthOk)}`}
            />
            {digits.length === 8 && age === null ? (
              <p role="alert" className="mt-1.5 text-[12px] font-bold text-rose-600">
                날짜를 다시 확인해 주세요.
              </p>
            ) : (
              digits !== kid.birth && (
                <p className="mt-1.5 text-[12px] text-amber-700">
                  바꾸면 아이도 새 생년월일로 들어와야 합니다.
                </p>
              )
            )}
          </div>

          <div>
            <p id="e-level" className={fieldLabel}>
              학교급 <span className="text-rose-600">*</span>
            </p>
            <div role="group" aria-labelledby="e-level" className="mt-2 flex flex-wrap gap-2">
              {schoolLevels.map((l) => {
                const on = form.level === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setForm((p) => ({ ...p, level: l.id, grade: "" }))}
                    className={`h-[3.25rem] min-w-[5.5rem] flex-1 rounded-[12px] border px-2 text-[15px] font-semibold transition-colors ${
                      on
                        ? "border-soft-primary bg-soft-primary-soft text-soft-primary"
                        : "border-soft-line bg-white text-soft-muted hover:bg-slate-50"
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="e-grade" className={fieldLabel}>
              학년 <span className="text-rose-600">*</span>
            </label>
            <select
              id="e-grade"
              value={form.grade}
              disabled={!level}
              onChange={(e) => set("grade", e.target.value)}
              aria-invalid={tried && !gradeOk}
              className={`mt-2 ${inputBad(tried && !!level && !gradeOk)} disabled:cursor-not-allowed disabled:bg-slate-50`}
            >
              <option value="">{level ? "학년을 고르세요" : "학교급을 먼저 고르세요"}</option>
              {level?.grades.map((g) => (
                <option key={g} value={String(g)}>
                  {g}학년
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <p id="e-has-phone" className={fieldLabel}>
              아이 휴대전화 <span className="text-rose-600">*</span>
            </p>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
              <div role="group" aria-labelledby="e-has-phone" className="flex gap-2">
                {[
                  { id: "yes", label: "있음" },
                  { id: "no", label: "없음" },
                ].map((o) => {
                  const on = form.hasPhone === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setForm((p) => ({ ...p, hasPhone: o.id, phone: "" }))}
                      className={`h-[3.25rem] flex-1 rounded-[12px] border text-[15px] font-semibold transition-colors ${
                        on
                          ? "border-soft-primary bg-soft-primary-soft text-soft-primary"
                          : "border-soft-line bg-white text-soft-muted hover:bg-slate-50"
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
              {form.hasPhone === "yes" && (
                <input
                  type="tel"
                  inputMode="numeric"
                  aria-label="아이 휴대전화 번호"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value.replace(/[^\d-]/g, "").slice(0, 13))}
                  placeholder="010-1234-5678"
                  aria-invalid={tried && !phoneOk}
                  className={`tabular-nums ${inputBad(tried && !phoneOk)}`}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      <section className={`${card} mt-4 ${cardPad}`}>
        <h2 className="text-[17px] font-bold text-soft-ink">선택 정보</h2>
        <div className="mt-5 grid gap-6">
          <div>
            <p id="e-gender" className={fieldLabel}>
              성별
            </p>
            <Chips
              labelledBy="e-gender"
              options={genders}
              picked={form.gender ? [form.gender] : []}
              onToggle={(v) => set("gender", form.gender === v ? "" : v)}
            />
          </div>

          <AddressField id="e-address" label="거주지 주소" value={address} onChange={setAddress} />

          <div>
            <p id="e-interest" className={fieldLabel}>
              관심 분야 <span className="font-normal text-soft-muted">(여러 개 고를 수 있어요)</span>
            </p>
            <Chips
              labelledBy="e-interest"
              options={interestAreas}
              picked={interests}
              onToggle={(v) => setInterests((p) => flip(p, v))}
            />
          </div>

          <div>
            <label htmlFor="e-observe" className={fieldLabel}>
              보호자가 관찰한 자녀 특성{" "}
              <span className="font-normal text-soft-muted">(진단 목적)</span>
            </label>
            <textarea
              id="e-observe"
              value={form.observation}
              maxLength={OBSERVATION_MAX}
              onChange={(e) => set("observation", e.target.value)}
              className={`mt-2 ${textarea}`}
            />
            <p className="mt-1.5 text-right text-[12px] tabular-nums text-soft-muted">
              {form.observation.length}/{OBSERVATION_MAX}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="e-school" className={fieldLabel}>
                학교명
              </label>
              <input
                id="e-school"
                value={form.school}
                onChange={(e) => set("school", e.target.value)}
                className={`mt-2 ${input}`}
              />
            </div>
          </div>

          <div>
            <p id="e-learning" className={fieldLabel}>
              학습 경험 <span className="font-normal text-soft-muted">(여러 개 고를 수 있어요)</span>
            </p>
            <Chips
              labelledBy="e-learning"
              options={learningKinds}
              picked={learning}
              onToggle={(v) => setLearning((p) => flip(p, v))}
            />
            <input
              aria-label="그 밖의 학습 경험"
              value={form.learningNote}
              onChange={(e) => set("learningNote", e.target.value)}
              placeholder="그 밖의 경험이 있으면 적어 주세요."
              className={`mt-3 ${input}`}
            />
          </div>
        </div>
      </section>

      {tried && !ready && (
        <p role="alert" className="mt-4 text-[13px] font-bold text-rose-600">
          {problem}
        </p>
      )}

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Link href={to()} className={`${btnGhost} w-full`}>
          취소
        </Link>
        <button type="button" onClick={save} className={`${btnPrimary} w-full`}>
          저장
        </button>
      </div>
    </>
  );
}

/* ───────────────────────── 삭제 뒤 · 학생 목록 ───────────────────────── */

function ListAfter({ removed }: { removed?: string }) {
  const rows = removed ? [seojun] : [haneul, seojun];
  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-soft-ink sm:text-[30px]">
          학생
        </h1>
        <span className={`${btnPrimary} min-h-[2.75rem] px-6 text-[14px]`}>학생 등록</span>
      </header>

      {removed && (
        <p
          role="status"
          className="mb-4 rounded-[12px] border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-[14px] font-semibold text-emerald-700"
        >
          {removed} 학생을 삭제했습니다.
        </p>
      )}

      <section className={`${card} overflow-hidden`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={listTh}>이름</th>
              <th className={listTh}>학교 · 학년</th>
              <th className={listTh}>생년월일</th>
              <th className={listTh}>접속코드</th>
              <th className={listTh}>진단</th>
              <th className={listTh}>관리</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((k) => (
              <tr key={k.name}>
                <td className={`${listTd} font-bold text-soft-ink`}>{k.name}</td>
                <td className={listTd}>
                  {k.school} · {k.level} {k.grade}학년
                </td>
                <td className={`${listTd} tabular-nums`}>{birthText(k.birth)}</td>
                <td className={`${listTd} tabular-nums`}>{formatCode(k.code)}</td>
                <td className={listTd}>{k.exams.length ? `${k.exams.length}건` : "—"}</td>
                <td className={listTd}>
                  <Link
                    href={k === seojun ? to("record") : to()}
                    className="font-semibold text-soft-primary hover:underline"
                  >
                    상세
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

/* ───────────────────────── 화면 ───────────────────────── */

export default function ChildManage({ state }: { state: string }) {
  const router = useRouter();

  const body = (() => {
    switch (state) {
      case "edit":
        return <Edit kid={haneul} tried={false} />;
      case "edit/error":
        return <Edit kid={broken} tried />;
      case "saved":
        return <Detail kid={haneul} saved base="" />;
      case "list":
        return <ListAfter />;
      case "deleted":
        return <ListAfter removed={haneul.name} />;
      case "record":
      case "record/delete":
        return <Detail kid={seojun} base="record" />;
      default:
        return <Detail kid={haneul} base="" />;
    }
  })();

  return (
    <DashFrame who="parent" at="/my/children" unread={0} bellHref={to()}>
      <div className="mx-auto w-full max-w-[60rem]">{body}</div>

      {/* 응시 기록이 없는 아이 — 함께 사라지는 것을 적고 바로 지운다 */}
      {state === "delete" && (
        <ConfirmDialog
          title={`${haneul.name} 학생을 삭제할까요?`}
          tone="danger"
          confirmLabel="삭제"
          cancelLabel="취소"
          body={
            <>
              함께 사라지는 것
              <ul className="mt-1.5 list-disc pl-5 text-soft-ink">
                <li>등록 정보 (필수 · 선택 정보)</li>
                <li>
                  접속코드 <b className="tabular-nums">{formatCode(haneul.code)}</b> — 더는 들어올
                  수 없습니다
                </li>
                <li>
                  남은 응시권 <b className="tabular-nums">{haneul.tickets}</b>매
                </li>
              </ul>
              <p className="mt-3 font-bold text-rose-600">삭제하면 되돌릴 수 없습니다.</p>
            </>
          }
          onCancel={() => router.push(to())}
          onConfirm={() => router.push(to("deleted"))}
        />
      )}

      {/* 응시 기록 · 결과가 있는 아이 — 여기서 지우지 않고 자료 파기 요청으로 보낸다 */}
      {state === "record/delete" && (
        <ConfirmDialog
          title="여기서는 삭제할 수 없습니다"
          confirmLabel="자료 파기 요청하기"
          cancelLabel="닫기"
          body={
            <>
              <b className="text-soft-ink">{seojun.name}</b> 학생은 진단 결과가 있습니다. 답안 ·
              설문 · 결과지를 함께 지우려면 <b className="text-soft-ink">자료 파기 요청</b>으로
              신청해 주세요. 파기가 끝나면 등록하신 연락처로 알려 드립니다.
            </>
          }
          onCancel={() => router.push(to("record"))}
          onConfirm={() => router.push("/mypage?section=withdraw")}
        />
      )}
    </DashFrame>
  );
}
