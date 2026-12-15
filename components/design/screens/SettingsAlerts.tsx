"use client";

import { useState } from "react";
import { accessReasons, can, currentRound, permissionIds, staffRoles, stubSections, userActions } from "@/lib/admin";
import { assessment, levels, questionCountText, subjects, totalQuestions } from "@/lib/exam";
import { company } from "@/lib/site";
import { Body, DescList, PageHead, Panel, SeedNote, Tag } from "@/components/admin2/ui";
import QualityPanel from "@/app/(admin2)/admin2/settings/QualityPanel";
import { row } from "@/app/(admin2)/admin2/settings/rows";
import ConsoleFrame from "../ConsoleFrame";

/**
 * 디자인 16 — 시스템 설정 · 알림 (실제 주소 /admin2/settings, 2026-12-14 요청).
 *
 * 지금 화면의 판들 맨 아래에 「알림」 판을 더했다. 채널(카카오 알림톡 · 메일 · SMS)마다 칸 하나 —
 * 맨 위에서 활성 · 비활성을 고르고, 아래 그 채널이 보내는 알림을 하나씩 켜고 끈다.
 * 채널마다 보내는 알림의 가짓수가 다르다(10 · 8 · 9개쯤). 실제 항목은 개발사가 가진 목록으로 다 채운다 —
 * 여기 적은 것은 예시다. 비활성이면 그 칸 전체가 꺼진다(고른 값은 남아 있어 다시 켜면 돌아온다).
 *
 * 값을 바꾸면 화면 아래 저장 줄이 켜진다. 다른 판들은 지금 화면 그대로다.
 * 상태  alerts  처음 · alerts/saved  저장한 뒤
 */

/** 채널마다 보내는 알림 — 예시. [이름, 처음에 켜 둠] */
const channels: { id: string; name: string; on: boolean; events: [string, boolean][] }[] = [
  {
    id: "kakao",
    name: "카카오 알림톡",
    on: true,
    events: [
      ["진단 생성 시", true],
      ["학생 진단 시작", true],
      ["진단 마감 하루 전", true],
      ["학생 진단 제출", true],
      ["진단 리포트 생성 시", true],
      ["결제 완료", true],
      ["환불 완료", true],
      ["면담 예약 확정", true],
      ["면담 하루 전", true],
      ["면담 결과 등록", false],
    ],
  },
  {
    id: "mail",
    name: "메일",
    on: true,
    events: [
      ["진단 생성 시", true],
      ["학생 진단 제출", false],
      ["진단 리포트 생성 시", true],
      ["결제 완료 · 영수증", true],
      ["환불 완료", true],
      ["면담 예약 확정", true],
      ["가입 승인", true],
      ["비밀번호 재설정", true],
    ],
  },
  {
    id: "sms",
    name: "SMS",
    on: false,
    events: [
      ["진단 생성 시", false],
      ["학생 진단 시작", false],
      ["진단 마감 하루 전", true],
      ["진단 리포트 생성 시", true],
      ["결제 완료", false],
      ["면담 예약 확정", false],
      ["면담 하루 전", true],
      ["인증번호", true],
      ["카카오 실패 시 대신 보냄", true],
    ],
  },
];

type Alerts = Record<string, { on: boolean; send: boolean[] }>;

const start: Alerts = Object.fromEntries(channels.map((c) => [c.id, { on: c.on, send: c.events.map((e) => e[1]) }]));
const same = (a: Alerts, b: Alerts) => JSON.stringify(a) === JSON.stringify(b);

const limits = Array.from(new Set(subjects.map((s) => s.limitMin)));
const limitText = limits.length === 1 ? `${limits[0]}분` : limits.map((v) => `${v}분`).join(" · ");
const totalMin = subjects.reduce((sum, s) => sum + s.limitMin, 0);
const systemRoles = staffRoles.filter((r) => can(r.id, "system.manage")).map((r) => r.short);
const stub = stubSections.settings;

export default function SettingsAlerts({ state }: { state: string }) {
  const [saved, setSaved] = useState(start);
  const [v, setV] = useState(start);
  const [done, setDone] = useState(state === "alerts/saved");
  /* 채점 확신도 — 이 값 미만인 문항은 사람이 채점한다 */
  const [cutSaved, setCutSaved] = useState("0.75");
  const [cut, setCut] = useState("0.75");
  const cutNum = Number(cut);
  const cutBad = cut.trim() === "" || !(cutNum > 0 && cutNum < 1);
  const dirty = !same(v, saved) || cut !== cutSaved;

  const patch = (id: string, next: Partial<Alerts[string]>) => {
    setDone(false);
    setV({ ...v, [id]: { ...v[id], ...next } });
  };

  return (
    <ConsoleFrame at="/admin2/settings">
      <PageHead title="시스템 설정" />

      <Body>
        {done && (
          <p className="a2-note mb-3" style={{ borderLeftColor: "var(--a2-ok)" }}>
            <b className="text-(--a2-ink)">설정을 저장했습니다.</b>
          </p>
        )}

        {/* ── 지금 화면 그대로 — 알림 판은 맨 아래 ── */}
        <div className="grid gap-3 xl:grid-cols-2">
          <Panel title="진단 설정" meta="응시 화면이 읽는 규격">
            <DescList
              rows={[
                row("검사 이름", `${assessment.name} (${assessment.ko})`, "lib/exam.ts"),
                row("응시 화면 회차 표기", assessment.round, "lib/exam.ts"),
                row("응시 화면 마감", <span className="a2-mono">{assessment.deadline}</span>, "lib/exam.ts"),
                row(
                  "운영 회차",
                  <>
                    {currentRound.label} <span className="a2-mono">{currentRound.period}</span>
                  </>,
                  "lib/admin.ts",
                ),
                row(
                  "과목",
                  <span className="flex flex-wrap gap-1">
                    {subjects.map((s) => (
                      <Tag key={s.id}>{s.short}</Tag>
                    ))}
                  </span>,
                  "lib/exam.ts",
                ),
                row("과목별 문항", <span className="a2-num">{questionCountText()}</span>, "lib/exam.ts"),
                row("과목당 제한 시간", <span className="a2-num">{limitText}</span>, "lib/exam.ts"),
                row(
                  "회차 전체",
                  <span className="a2-num">
                    {subjects.length}과목 · {totalQuestions()}문항 · {totalMin}분
                  </span>,
                  "lib/exam.ts",
                ),
                row("문항 위계", levels.map((l) => `${l.id} ${l.name}`).join(" · "), "lib/exam.ts"),
              ]}
            />
          </Panel>

          <QualityPanel
            cut={
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                확신도
                <input
                  className="a2-input a2-num w-20!"
                  type="number"
                  inputMode="decimal"
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  value={cut}
                  aria-label="채점 확신도"
                  aria-invalid={cutBad}
                  onChange={(e) => {
                    setDone(false);
                    setCut(e.target.value);
                  }}
                />
                미만은 사람에게
                {cutBad && <span className="a2-t-xs text-(--a2-danger)">0과 1 사이 값을 넣어 주세요.</span>}
              </span>
            }
          />

          <Panel title="권한·개인정보" meta="열람 규칙은 화면이 아니라 코드가 강제한다">
            <DescList
              rows={[
                row(
                  "이 화면 권한",
                  <>
                    <span className="a2-mono">system.manage</span> · {systemRoles.join(" · ")}
                  </>,
                  "lib/admin.ts",
                ),
                row(
                  "권한·역할",
                  <>
                    권한 <span className="a2-num">{permissionIds.length}</span>개 · 역할{" "}
                    <span className="a2-num">{staffRoles.length}</span>가지
                  </>,
                  "lib/admin.ts",
                ),
                row("연락처 표기", "마스킹된 값만. 원문 칸을 두지 않는다", "lib/admin.ts"),
                row("개인정보 열람", "사유 입력 강제 · 전건 감사 로그", "lib/admin.ts"),
                row(
                  "표준 열람 사유",
                  <span className="flex flex-wrap gap-1">
                    {accessReasons.map((r) => (
                      <Tag key={r}>{r}</Tag>
                    ))}
                  </span>,
                  "lib/admin.ts",
                ),
                row(
                  "계정 정지 사유",
                  <>
                    <span className="a2-num">{userActions.suspend.reasons.length}</span>가지 · 되돌릴 수 있음
                  </>,
                  "lib/admin.ts",
                ),
                row(
                  "계정 삭제 사유",
                  <>
                    <span className="a2-num">{userActions.delete.reasons.length}</span>가지 · 되돌릴 수 없음
                  </>,
                  "lib/admin.ts",
                ),
              ]}
            />
          </Panel>

          <Panel title="기관 정보" meta="공개 존 푸터와 같은 출처">
            <DescList
              rows={[
                row("상호", company.name, "lib/site.ts"),
                row("대표", company.ceo, "lib/site.ts"),
                row("사업자등록번호", <span className="a2-mono">{company.bizNo}</span>, "lib/site.ts"),
                row("주소", company.address, "lib/site.ts"),
                row("대표전화", <span className="a2-mono">{company.tel}</span>, "lib/site.ts"),
                row("이메일", <span className="a2-mono">{company.email}</span>, "lib/site.ts"),
                row("상담 시간", company.hours, "lib/site.ts"),
              ]}
            />
          </Panel>
        </div>

        <Panel className="mt-3" title="아직 값이 없는 항목" meta={stub.id}>
          <ul className="space-y-1 a2-t-sm text-(--a2-ink-2)">
            {stub.todo.map((t) => (
              <li key={t} className="flex gap-2">
                <span aria-hidden className="a2-dot mt-1.5 shrink-0 text-(--a2-ink-4)" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="알림" meta="채널을 켜고, 보낼 알림을 고릅니다" flush className="mt-3">
          <div className="grid divide-(--a2-line) md:grid-cols-3 md:divide-x">
            {channels.map((c) => {
              const x = v[c.id];
              const n = x.send.filter(Boolean).length;
              return (
                <section key={c.id} className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-(--a2-line) bg-(--a2-raised) px-3 py-2.5">
                    <h3 className="a2-t-sm mr-auto font-bold text-(--a2-ink)">{c.name}</h3>
                    {(["활성", "비활성"] as const).map((k) => (
                      <label key={k} className="a2-choice">
                        <input
                          type="radio"
                          name={`on-${c.id}`}
                          checked={x.on === (k === "활성")}
                          onChange={() => patch(c.id, { on: k === "활성" })}
                        />
                        {k}
                      </label>
                    ))}
                  </div>
                  <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
                    <span className="a2-t-xs text-(--a2-ink-4)">
                      {x.on ? `${n} / ${c.events.length}개 보냄` : "보내지 않음"}
                    </span>
                    <label className="a2-choice">
                      <input
                        type="checkbox"
                        disabled={!x.on}
                        checked={n === c.events.length}
                        ref={(el) => {
                          if (el) el.indeterminate = n > 0 && n < c.events.length;
                        }}
                        onChange={(e) => patch(c.id, { send: c.events.map(() => e.target.checked) })}
                      />
                      모두
                    </label>
                  </div>
                  <ul className="px-3 pb-2.5">
                    {c.events.map(([name], i) => (
                      <li key={name} className="border-b border-(--a2-line) py-1.5 last:border-b-0">
                        <label className="a2-choice">
                          <input
                            type="checkbox"
                            disabled={!x.on}
                            checked={x.send[i]}
                            onChange={(e) => patch(c.id, { send: x.send.map((s, j) => (j === i ? e.target.checked : s)) })}
                          />
                          {name}
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </Panel>

        {/* 저장 줄 — 알림 설정을 손대면 켜진다 */}
        <div className="sticky bottom-0 z-10 -mx-3 mt-3 border-t border-(--a2-line) bg-(--a2-panel)/95 px-3 py-2.5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <span className="mr-auto a2-t-xs text-(--a2-ink-4)">
              {dirty ? "저장하지 않은 변경이 있습니다." : "마지막 수정 2026-12-14 10:20 · 박서준"}
            </span>
            <button type="button" className="a2-btn" disabled={!dirty}
              onClick={() => {
                setV(saved);
                setCut(cutSaved);
              }}
            >
              취소
            </button>
            <button
              type="button"
              className="a2-btn a2-btn-primary"
              disabled={!dirty || cutBad}
              onClick={() => {
                setSaved(v);
                setCutSaved(String(cutNum));
                setCut(String(cutNum));
                setDone(true);
              }}
            >
              저장
            </button>
          </div>
        </div>
      </Body>

      <SeedNote>알림의 보내는 때는 예시입니다. 실제 항목은 개발사 목록으로 채웁니다.</SeedNote>
    </ConsoleFrame>
  );
}
