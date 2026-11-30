import { phases, shotOf, steps, type ShotId, type Step } from "@/components/design7/steps";
import { escapeHtml } from "./richText";

/**
 * 공지 「처음 오신 학부모님, 이렇게 시작하세요」의 본문 — 게시판 글 하나로 서는 HTML(2026-11-30 사용자 요청).
 * /design7의 화면 열셋을 네 단계로 묶어 **한 글에 다 편다** — 화면 목록을 옆에 두지 않고 내려가며 읽는다.
 * 화면과 설명은 components/design7/steps.ts에서 오고, 본인인증만 시연용 단추가 안 보이는 캡처로 바꾼다.
 */
const SIGNUP = "/signup/type";

type Section = Pick<Step, "title" | "lead" | "points" | "note"> & { shot: ShotId };

const changed: Partial<Record<ShotId, Partial<Section>>> = {
  "07-verify": {
    shot: "99-verify-button",
    points: [
      {
        label: "휴대폰 인증하기",
        text: "본인확인 창에서 인증하면 휴대폰 번호와 생년월일만 돌아옵니다. 만 19세 이상이어야 학부모로 가입됩니다.",
      },
    ],
    note: undefined,
  },
};

const img = (shot: ShotId, alt: string) =>
  `<img src="/notice/parent-guide/${shot}.webp" alt="${escapeHtml(alt)}" width="${Math.min(shotOf(shot).width, 900)}">`;

const section = (step: Step, i: number) => {
  const s: Section = { ...step, ...changed[step.shot] };
  const shot = img(s.shot, `${s.title} 화면`);
  return [
    `<h3>${i + 1}. ${escapeHtml(s.title)}</h3>`,
    `<p>${escapeHtml(s.lead)}</p>`,
    /* 첫 화면은 안내 공지 그림이다 — 공지처럼 누르면 회원가입으로 간다 */
    s.shot === "01-notice" ? `<a href="${SIGNUP}">${shot}</a>` : shot,
    `<ol>${s.points.map((p) => `<li><strong>${escapeHtml(p.label)}</strong>: ${escapeHtml(p.text)}</li>`).join("")}</ol>`,
    s.note ? `<p>※ ${escapeHtml(s.note)}</p>` : "",
  ].join("");
};

/** 홈 팝업에 세우는 그림 */
export const PARENT_POSTER = "/notice/parent-guide/poster.png";

export const parentGuideBody = [
  `<p>회원가입부터 자녀 등록, 학생 접속코드 발급까지 화면 ${steps.length}개를 차례로 안내해 드립니다. 그림의 번호는 아래 설명의 번호와 같습니다.</p>`,
  ...phases.map((p) => `<h2>${escapeHtml(p.name)}</h2>${p.steps.map(section).join("")}`),
  `<hr><p><a href="${SIGNUP}"><strong>회원가입하기</strong></a></p>`,
].join("\n");
