"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  answerText,
  assessment,
  blankFilled,
  FREE_LIMIT_MIN,
  SUBJECT_IDS,
  examOrderOf,
  freeOrder,
  joinBlanks,
  markLabel,
  screensOf,
  subjects,
  tierQuestions,
  SLOT,
  slotValues,
  splitBlanks,
  splitPairs,
  splitUpload,
  standsAlone,
  subjectOf,
  type Blank,
  type Block,
  type Brief,
  type Figure,
  type Mark,
  type Question,
  type SubjectId,
  type Table,
} from "@/lib/exam";
import {
  finishFreeReflection,
  finishReflection,
  forfeitFree,
  forfeitSubject,
  limitOf,
  restartFree,
  restartSubject,
  reflectionReasons,
  setAnswer,
  setReflection,
  setReflectionPick,
  startFree,
  startSubject,
  submitFree,
  submitSubject,
  toggleMark,
  useExamRecord,
  useHydrated,
  type ExamRecord,
  type ExamStatus,
} from "@/lib/examStore";
import { useSession } from "@/lib/authStore";
import { hasSlots, slotFlows, slotKindOf, type SlotMark, type SlotRun } from "@/lib/answerSlots";
import { renderDetail } from "@/lib/richText";
import { useExamConfig } from "@/lib/roundStore";
import { quarterLabel, seasonOf, trackOf } from "@/lib/examCatalog";
import { formatCode, useRoster } from "@/lib/roster";
import { useWallet } from "@/lib/ticketStore";
import ExamCover from "./ExamCover";
import ExamPrecheck from "./ExamPrecheck";
import { ItemWatermark, watermarkOf } from "./ExamWatermark";
import { addSpoken, DictateBar, DictateButton, DictateOn, ImageAnswer, ListenClip } from "./AnswerMedia";
import MatchAnswer, { type MatchPick } from "./MatchAnswer";
import {
  askExamExit,
  enterFullscreen,
  leaveFullscreen,
  useExamExitRequest,
} from "@/lib/fullscreen";
import { ArrowRight, CheckIcon, GearIcon } from "@/components/Icons";
import { btnDanger, btnGhost, btnPrimary, eyebrow, panel } from "./ui";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/**
 * 응답으로 인정되는지 — 객관식은 선택, 괄호 칸은 모든 칸, 서술형은 최소 글자 수.
 * 선 잇기는 이어야 할 만큼의 선을 이었을 때다. 다섯을 이어야 하는 문항에 선 하나만 긋고
 * 넘어간 것을 「답한 문항」으로 세면, 제출 전에 남은 문항을 알려 주는 셈이 틀어진다.
 */
export function isAnswered(q: Question, value: number | string | undefined) {
  if (value === undefined) return false;
  if (q.type === "choice") return typeof value === "number";
  if (q.upload) return splitUpload(value) !== null;
  if (q.match) return splitPairs(value, q.match).length >= q.match.pairs.length;
  if (q.blanks) {
    const values = splitBlanks(value, q.blanks.length);
    return q.blanks.every((b, i) => blankFilled(b, values[i]));
  }
  return typeof value === "string" && value.trim().length >= (q.minLength ?? 1);
}

/**
 * 응시 한 판이 보는 범위 — **유료 진단의 과목 하나**이거나 **무료 진단 전체**다.
 *
 * 유료 진단은 과목마다 따로 들어간다(과목당 40분이 과목을 갈라 놓는 근거다). 무료 진단은
 * 과목을 고르지 않고 20문항을 한 번에 이어서 푼다 — 절차가 그것을 시험 하나로 적고 있다.
 *
 * 둘이 화면을 나눠 쓰는 까닭은 아이가 보는 것이 같아서다. 왼쪽 자료 · 가운데 문제 ·
 * 오른쪽 문항 이동판 · 시계 · 제출 · 해석 작성이 모두 그대로다. 다른 것은 **무엇을 한 판으로
 * 세는가**뿐이라, 그 셈만 아래 Sheet로 모으고 화면은 하나로 둔다.
 *
 * ── 갈래는 주소가 정한다 ──
 * 예전에는 같은 과목 주소(/exam/session/수학)에서 저장된 record.tier를 읽어 무료인지
 * 유료인지를 갈랐다. 같은 주소가 브라우저에 남은 값에 따라 다른 시험을 열면, 화면을
 * 열어 보려는 사람은 먼저 그 값을 맞춰 놓아야 하고 어느 갈래를 보고 있는지도 주소에
 * 적혀 있지 않다. 이제 갈래마다 주소가 따로다 —
 *
 *   /exam/session/trial/[회차]/[학년]  비회원 셋트
 *   /exam/session/free                회원 무료 진단
 *   /exam/session/paid/[과목]          회원 유료 진단
 */
export type ExamScope = { kind: "paid"; subject: SubjectId } | { kind: "free" };

/**
 * 한 판의 상태와 손잡이.
 *
 * 저장은 그대로 과목마다 나뉘어 있다(lib/examStore.ts). 무료 진단은 그 셋을 하나로 합쳐
 * 읽고, 고칠 때는 셋을 한 번에 움직인다 — 국어만 제출되고 수학은 미시작으로 남는 상태가
 * 생기면 아이는 한 번 낸 시험이 왜 반만 끝났는지 알 수 없다.
 */
type Sheet = {
  /** 화면 머리에 적는 이름 — 「수학」 · 「무료 진단」 */
  title: string;
  /** 지금 열린 문항 — 푸는 차례대로 */
  list: Question[];
  /** 갈래를 올리면 열릴 문항까지 — 문항 이동판이 점선으로 세운다 */
  full: Question[];
  /** 한 화면에 함께 서는 문항 묶음 */
  screens: Question[][];
  /** 문항 이동판을 과목으로 갈라 세울까 — 과목이 섞인 판(무료 진단)만 그렇다 */
  grouped: boolean;
  answers: Record<string, number | string>;
  /** 체크해 둔 문항 ID */
  marks: string[];
  reflections: Record<string, string>;
  reflectionPicks: Record<string, string>;
  status: ExamStatus;
  startedAt: string | null;
  reflectionAt: string | null;
  attemptsLeft: number;
  limitMin: number;
  /** 이번 회차에서 빠진 판인가 — 무료 진단은 과목을 통째로 보므로 늘 false다 */
  disabled: boolean;
  start: () => void;
  submit: () => void;
  forfeit: () => void;
  restart: () => void;
  answer: (q: Question, v: number | string) => void;
  /** 문항 체크를 켜고 끈다 */
  mark: (q: Question) => void;
  reflect: (q: Question, text: string) => void;
  pick: (q: Question, reasonId: string | null) => void;
  finish: () => void;
};

/** 여럿을 하나로 접을 때 — 하나라도 있으면 그것, 없으면 기본값 */
function foldStatus(list: ExamStatus[]): ExamStatus {
  if (list.every((s) => s === "submitted")) return "submitted";
  if (list.some((s) => s === "forfeited")) return "forfeited";
  if (list.some((s) => s === "in-progress")) return "in-progress";
  return "ready";
}

function useSheet(studentId: string, scope: ExamScope, record: ExamRecord): Sheet {
  const config = useExamConfig();

  if (scope.kind === "free") {
    const list = freeOrder();
    const recs = SUBJECT_IDS.map((id) => record.subjects[id]);
    const merge = <T,>(pick: (r: (typeof recs)[number]) => Record<string, T>) =>
      Object.assign({}, ...recs.map(pick)) as Record<string, T>;
    /* 과목 차례대로 화면을 잇는다 — 번호는 1부터 20까지 죽 이어진다 */
    const screens = SUBJECT_IDS.flatMap((id) =>
      screensOf(id)
        .map((sc) => sc.filter((q) => list.includes(q)))
        .filter((sc) => sc.length > 0),
    );
    return {
      title: "무료 진단",
      list,
      grouped: true,
      /* 무료 진단에서 잠긴 문항은 유료 진단이 여는 것이다 — 세 과목을 모두 늘어놓는다 */
      full: SUBJECT_IDS.flatMap((id) => examOrderOf(id)),
      screens,
      answers: merge((r) => r.answers),
      marks: recs.flatMap((r) => r.marks),
      reflections: merge((r) => r.reflections),
      reflectionPicks: merge((r) => r.reflectionPicks),
      status: foldStatus(recs.map((r) => r.status)),
      startedAt: recs.map((r) => r.startedAt).find(Boolean) ?? null,
      /* 셋이 다 끝나야 해석이 끝난 것이다 */
      reflectionAt: recs.every((r) => r.reflectionAt) ? recs[0].reflectionAt : null,
      attemptsLeft: Math.min(...recs.map((r) => r.attemptsLeft)),
      limitMin: recs[0].limitMin ?? FREE_LIMIT_MIN,
      disabled: false,
      start: () => startFree(studentId, FREE_LIMIT_MIN),
      submit: () => submitFree(studentId),
      forfeit: () => forfeitFree(studentId),
      restart: () => restartFree(studentId),
      answer: (q, v) => setAnswer(studentId, q.subject, q.id, v),
      mark: (q) => toggleMark(studentId, q.subject, q.id),
      reflect: (q, text) => setReflection(studentId, q.subject, q.id, text),
      pick: (q, reasonId) => setReflectionPick(studentId, q.subject, q.id, reasonId),
      finish: () => finishFreeReflection(studentId),
    };
  }

  const subject = scope.subject;
  const rec = record.subjects[subject];
  /* 갈래는 주소가 정한다 — 이 주소는 유료 진단이므로 저장된 record.tier를 보지 않는다 */
  const list = tierQuestions("paid", subject);
  return {
    title: subjectOf(subject)!.name,
    list,
    grouped: false,
    full: examOrderOf(subject),
    screens: screensOf(subject)
      .map((sc) => sc.filter((q) => list.includes(q)))
      .filter((sc) => sc.length > 0),
    answers: rec.answers,
    marks: rec.marks,
    reflections: rec.reflections,
    reflectionPicks: rec.reflectionPicks,
    status: rec.status,
    startedAt: rec.startedAt,
    reflectionAt: rec.reflectionAt,
    attemptsLeft: rec.attemptsLeft,
    limitMin: rec.limitMin ?? limitOf(studentId, subject),
    disabled: !config.enabled[subject],
    start: () => startSubject(studentId, subject),
    submit: () => submitSubject(studentId, subject),
    forfeit: () => forfeitSubject(studentId, subject),
    restart: () => restartSubject(studentId, subject),
    answer: (q, v) => setAnswer(studentId, subject, q.id, v),
    mark: (q) => toggleMark(studentId, subject, q.id),
    reflect: (q, text) => setReflection(studentId, subject, q.id, text),
    pick: (q, reasonId) => setReflectionPick(studentId, subject, q.id, reasonId),
    finish: () => finishReflection(studentId, subject),
  };
}

/**
 * 가장 최근에 접수한 진단과, 그 회차의 해 · 분기(「2026학년도 3분기」).
 *
 * 표지의 첫 줄 · 학년 · 워터마크가 여기서 온다. 표지 안에서만 셈하던 것을 밖으로 뺀 까닭은
 * 표지를 넘긴 뒤의 문항지도 같은 워터마크를 깔기 때문이다 — 두 곳이 따로 셈하면 표지와
 * 문항지에 서로 다른 해가 찍히는 날이 온다.
 */
function useApplied(studentId: string) {
  const config = useExamConfig();
  const wallet = useWallet(studentId);
  const applied = wallet.used[wallet.used.length - 1] ?? null;
  const at = applied ? seasonOf({ id: applied.round, opensOn: "" }) : null;
  return {
    applied,
    season: at ? `${at.year}학년도 ${quarterLabel(at.quarter)}` : config.roundLabel,
  };
}

export default function ExamSession({ scope }: { scope: ExamScope }) {
  const hydrated = useHydrated();
  const session = useSession();
  const studentId = session?.studentId ?? "demo";
  const record = useExamRecord(studentId);
  const config = useExamConfig();
  /** 지금 푸는 문제의 차례(0부터) — 한 화면에 문제 하나 */
  const [index, setIndex] = useState(0);
  const [askForfeit, setAskForfeit] = useState(false);
  const [askSubmit, setAskSubmit] = useState(false);
  /**
   * 제출한 뒤 해석을 어떻게 할 것인가 — 방금 제출한 사람에게만 묻는다.
   *
   *   ask    답안을 막 냈다. 지금 쓸지 나중에 할지 묻는 중
   *   doing  지금 쓰기로 했다
   *   later  나중에 하기로 했다
   *   null   이 창에서 제출한 적이 없다 — 평가 판의 「해석 작성」으로 다시 들어온 사람이다.
   *          그 사람은 이미 「쓰겠다」를 누르고 온 것이라 또 묻지 않고 바로 연다
   */
  const [reflect, setReflect] = useState<"ask" | "doing" | "later" | null>(null);
  const [elapsed, setElapsed] = useState(0);
  /** 안내 화면을 지나 실제 응시를 시작했는지 */
  const [entered, setEntered] = useState(false);
  /** 화면 설정 — 글자 크기 · 바탕색(하단 바의 톱니바퀴) */
  const view = useExamView();
  /** 응시 전 점검(듣기 · 말하기 · 화면 사용법)을 지났는지 — 마쳤거나 건너뛰었으면 표지로 */
  const [prechecked, setPrechecked] = useState(false);

  /**
   * 이 판이 여는 문항과 손잡이 — 과목 하나이거나 무료 진단 스물이다.
   *
   * 문항 은행 전체를 세지 않는다. 무료 진단을 보는 아이에게 「총 50문항」이라 적고 20문항만
   * 열면 시험이 끊긴 것으로 읽히고, 제출도 영원히 막힌다 — 아래 셈이 모두 이 목록을 센다.
   */
  const sheet = useSheet(studentId, scope, record);
  const { list, full } = sheet;
  const running = sheet.status === "ready" || sheet.status === "in-progress";
  /* 표지에 깔린 워터마크를 넘긴 뒤의 문항에도 겹쳐 깐다 — 표지와 같은 해를 읽는다 */
  const { season } = useApplied(studentId);
  const watermark = watermarkOf(season);

  /**
   * 제한 시간은 **시작할 때의 값**을 쓴다.
   *
   * 회차 설정(ADM-05)에서 관리자가 도중에 시간을 줄여도 지금 풀고 있는 아이의 시계는
   * 줄지 않는다. 아직 시작하지 않았으면 지금 설정을 그대로 보여 준다.
   */
  const limitMin = sheet.limitMin;
  const startedAt = sheet.startedAt;

  useEffect(() => {
    if (!running || !entered) return;
    const tick = () => {
      const started = startedAt ? new Date(startedAt).getTime() : Date.now();
      setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [running, entered, startedAt]);

  /**
   * 시간이 다 되면 자동 제출.
   *
   * 마무리 시간을 함께 두는 까닭은 서술형 때문이다. 문장 한가운데서 잘린 답은
   * 채점자가 무슨 말인지 읽을 수 없고, 그러면 그 아이는 쓸 줄 몰라서가 아니라
   * 시계 때문에 낮은 값을 받는다.
   */
  const autoSubmit = sheet.submit;
  useEffect(() => {
    if (!running || !entered || !config.autoSubmit) return;
    if (elapsed < (limitMin + config.graceMin) * 60) return;
    autoSubmit();
  }, [running, entered, elapsed, limitMin, config.autoSubmit, config.graceMin, autoSubmit]);

  /* ESC · 헤더의 「나가기」 · 전체화면 해제 — 모두 나갈지 묻는다 */
  useExamExitRequest(running && entered, () => setAskForfeit(true));

  if (!hydrated) {
    return (
      <div className="container-x py-20 text-center text-[13px] text-exam-muted">
        응시 정보를 불러오는 중입니다…
      </div>
    );
  }

  /**
   * 제출 후 — 해석은 **선택**이다.
   *
   * 예전에는 제출하면 해석 화면으로 곧장 떨어지고, 모든 문항을 채워야만 나갈 수 있었다.
   * 시험을 막 끝낸 아이에게 열 문항을 되짚게 하면서 나갈 문을 잠가 두면, 남는 것은 생각이
   * 아니라 빨리 지나가려고 아무거나 고른 기록이다. 그래서 묻고, 아니라고 하면 한 번만 더
   * 권하고 보낸다. 쓰지 않은 해석은 사라지지 않는다 — 평가 판의 「해석 작성」이 그대로
   * 남아 언제든 이어서 쓸 수 있다.
   */
  if (sheet.status === "submitted") {
    if (sheet.reflectionAt) return <Submitted title={sheet.title} />;
    if (reflect === "later") return <Submitted title={sheet.title} pending onReflect={() => setReflect("doing")} />;
    if (reflect === "ask") {
      return (
        <>
          <Submitted title={sheet.title} pending onReflect={() => setReflect("doing")} />
          <ReflectAskDialog
            onDo={() => setReflect("doing")}
            onLater={async () => {
              await leaveFullscreen();
              setReflect("later");
            }}
          />
        </>
      );
    }
    return (
      <ReflectionStep
        sheet={sheet}
        watermark={watermark}
        view={view}
        onLater={async () => {
          await leaveFullscreen();
          setReflect("later");
        }}
      />
    );
  }
  if (sheet.status === "forfeited") return <Forfeited sheet={sheet} />;

  /* 이번 회차에서 뺀 과목 — 주소를 직접 쳐서 들어오는 길도 막는다. 다만 이미 시작한
     아이는 그대로 마치게 둔다. 중간에 문이 닫히면 그 아이의 답은 갈 곳이 없다. */
  if (sheet.disabled && !sheet.startedAt) {
    return (
      <div className="container-x flex min-h-full items-center py-10">
        <div className={`mx-auto w-full max-w-xl p-8 md:p-10 ${panel}`}>
          <p className={eyebrow}>응시 안내</p>
          <h1 className="mt-3 text-[24px] font-black tracking-tight text-exam-text">
            {sheet.title}은 이번 회차에 보지 않습니다
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-exam-muted">
            이번 회차의 응시 과목에서 빠져 있습니다. 지금까지 본 과목의 기록은 그대로 남아 있습니다.
          </p>
          <Link href="/student/exams" className={`mt-8 ${btnPrimary}`}>
            내 진단으로 돌아가기
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  /* 응시 전 점검 — 표지보다 먼저 선다. 이미 시작한 판에 다시 들어온 아이는 건너뛴다(점검은
     시간이 흐르기 전에만 의미가 있다) */
  if (!entered && !prechecked && !sheet.startedAt) {
    return (
      <ExamPrecheck
        limitText={`${limitMin}분`}
        onDone={() => setPrechecked(true)}
        onSkip={() => setPrechecked(true)}
      />
    );
  }

  // 응시 전 안내 화면 (전체화면 진입 지점)
  if (!entered) {
    return (
      <StartGate
        scope={scope}
        studentId={studentId}
        title={sheet.title}
        note={
          scope.kind === "free"
            ? subjects.map((x) => x.short + " " + tierQuestions("free", x.id).length).join(" · ") +
              "문항을 한 번에 이어서 풉니다. 과목을 따로 고르지 않습니다."
            : null
        }
        onStart={async () => {
          await enterFullscreen();
          sheet.start();
          setEntered(true);
        }}
      />
    );
  }

  /* 넘기는 단위는 **화면**이다 — 기본은 문제 하나, 세트 안의 작은 묶음(group)이면 그
     문제들이 함께 선다. 세트면 왼쪽 자료는 그대로 둔 채 오른쪽만 바뀐다 */
  const order = list;
  const screens = sheet.screens;
  const screen = screens[Math.min(index, screens.length - 1)];
  const question = screen[0];
  const doneCount = list.filter((q) => isAnswered(q, sheet.answers[q.id])).length;
  const remain = Math.max(0, limitMin * 60 - elapsed);
  const isLast = index === screens.length - 1;
  const unanswered = list.length - doneCount;
  const goTo = (q: Question) => setIndex(screens.findIndex((sc) => sc.includes(q)));

  return (
    /* 머리는 응시 존 레이아웃이 한 줄로 세운다(ExamStatusBar) — 여기서 또 그리지 않는다 */
    <div
      className="flex h-[calc(100dvh-4rem)] flex-col overflow-hidden bg-exam-bg"
      style={paperStyle(view.paper)}
    >
      {/* 본문 — 좌: 자료(보기) / 가운데: 문제 / 우: 문항 이동판 */}
      <div className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_14rem] lg:overflow-hidden">
        <TextZoomProvider scale={view.scale}>
          <BriefPanel
            brief={question.brief}
            range={setRange(order, question)}
            watermark={watermark}
          />

          <ScreenColumn
            order={order}
            screen={screen}
            watermark={watermark}
            renderQuestion={(q) => (
              <QuestionBody
                key={q.id}
                q={q}
                num={order.indexOf(q) + 1}
                value={sheet.answers[q.id]}
                onAnswer={(v) => sheet.answer(q, v)}
                watermark={watermark}
                marked={sheet.marks.includes(q.id)}
                onMark={() => sheet.mark(q)}
              />
            )}
          />
        </TextZoomProvider>

        <QuestionPad
          /**
           * 번호판에 무엇을 늘어놓을까.
           *
           * 과목 하나를 볼 때는 잠긴 문항까지 세운다 — 열린 것이 앞에서부터라 번호가 1부터
           * 죽 이어지고, 점선 번호가 「더 있다」를 말해 준다.
           *
           * 무료 진단은 열린 것만 세운다. 국어 앞 4 · 수학 앞 8 · 과학 앞 8이라 잠긴 문항이
           * 사이사이에 끼고, 그것까지 늘어놓으면 스무 문항을 푸는 아이가 40번까지 붙은
           * 번호판을 보게 된다 — 머리의 「문항 3 / 20」과 번호판이 서로 다른 말을 한다.
           */
          list={scope.kind === "free" ? order : full}
          /* 무료 진단은 과목이 섞여 있어 번호판을 과목으로 갈라 세운다 */
          grouped={sheet.grouped}
          /* 세트면 같은 자료를 읽는 문제들이 「함께 서 있는 것」이다 — 지금 오른쪽에 선
             문제는 isCurrent가 따로 말한다 */
          isHere={(q) => q.setId === question.setId && order.includes(q)}
          isCurrent={(q) => screen.includes(q)}
          isDone={(q) => order.includes(q) && isAnswered(q, sheet.answers[q.id])}
          isLocked={(q) => !order.includes(q)}
          isMarked={(q) => sheet.marks.includes(q.id)}
          onPick={(q) => {
            if (order.includes(q)) goTo(q);
          }}
          doneLabel="푼 문항"
          doneVerb="응답함"
          leftLabel="안 푼 문항"
          /* 「점선 번호는 … 풀 수 있습니다」 같은 판 아래 안내는 걷었다(2026-10-28 요청) — 점선
             테두리만으로 지금 풀 수 없는 문항임을 말한다 */
        />
      </div>

      {/* 하단 바 — 왼쪽 끝에 화면 설정(그 안에 나가기), 가운데에 이전 · 다음, 오른쪽 끝(이동판
          아래)에 제출하기. ESC도 나갈지 묻는다 */}
      <PageNav
        settings={
          <ExamSettings
            open={view.open}
            onOpenChange={view.setOpen}
            scale={view.scale}
            onScale={view.setScale}
            paper={view.paper}
            onPaper={view.setPaper}
            onExit={() => setAskForfeit(true)}
          />
        }
        onPrev={() => setIndex((i) => Math.max(0, i - 1))}
        prevDisabled={index === 0}
        onNext={() => setIndex((i) => Math.min(screens.length - 1, i + 1))}
        nextDisabled={isLast}
        submit={{ label: "제출하기", onClick: () => setAskSubmit(true) }}
        position={pagePosition(order, screen)}
      />

      {askForfeit && (
        <ForfeitDialog
          subjectName={sheet.title}
          remain={`${pad(Math.floor(remain / 60))}:${pad(remain % 60)}`}
          onCancel={() => {
            /* 전체화면이 꺼진 채 물었으면 이 클릭 안에서 다시 들어간다 */
            enterFullscreen();
            setAskForfeit(false);
          }}
          onConfirm={() => sheet.forfeit()}
        />
      )}

      {askSubmit && (
        <SubmitDialog
          subjectName={sheet.title}
          unanswered={unanswered}
          onCancel={() => setAskSubmit(false)}
          onConfirm={() => {
            sheet.submit();
            setAskSubmit(false);
            setReflect("ask");
          }}
        />
      )}
    </div>
  );
}

/* ───────────────────────── 문항 이동판 ───────────────────────── */

/**
 * 오른쪽에 붙는 문항 이동판(리모컨).
 *
 * 문항이 열 개가 되면 「이전·다음」만으로는 6번에서 2번으로 돌아갈 수가 없다. 번호를
 * 늘어놓아 아무 데나 바로 갈 수 있게 했다. S위계로 묶지 않는다 — 위계는 채점과 리포트가
 * 읽는 축이지 학생에게 보일 이름이 아니다.
 *
 * ── 번호 칸의 세 모양 (2026-10-28) ──
 *   푼 문항     검정으로 칠한다 — 한눈에 잘 보여야 한다(사용자 요청)
 *   안 푼 문항  흰 바탕에 옅은 회색 번호
 *   체크한 문항 칸 오른쪽 위에 체크 표시 — 푼 것 · 안 푼 것 어느 쪽에도 겹쳐 붙는다
 * 지금 보고 있는 문항은 칸 바깥에 테두리를 한 겹 더 두른다. 칸을 칠하는 것은 「풀었는가」의
 * 몫이라, 지금 자리까지 칠하면 지금 문항을 풀었는지가 판에서 안 보인다. 판 아래에 세 가지의
 * 수를 그 모양의 견본과 함께 적어, 견본이 곧 범례가 된다. 낱낱의 상태는 번호마다 붙인
 * aria-label(「문항 3 응답함 · 체크함」)이 따로 말한다.
 */
export function QuestionPad({
  list,
  grouped = false,
  isHere,
  isCurrent,
  isDone,
  isLocked = () => false,
  isMarked,
  onPick,
  doneLabel,
  doneVerb,
  leftLabel = "남은 문항",
  footnote,
}: {
  /** 판에 늘어놓을 문항 — 잠긴 것까지 모두. 푸는 차례 그대로다 */
  list: Question[];
  /**
   * 번호를 과목으로 갈라 세울까.
   *
   * 무료 진단은 국어 4 · 수학 8 · 과학 8이 한 판에 섞여 있다. 번호만 스물을 늘어놓으면
   * 13번이 어느 과목인지 알 수 없어, 「과학은 아직 손도 안 댔다」를 눈으로 셀 수 없다.
   * 번호는 1부터 끝까지 이어 붙이고 머리글만 갈라 둔다.
   */
  grouped?: boolean;
  /**
   * 지금 화면에 서 있는 문항인가.
   *
   * 번호(index)를 받던 것을 바꿨다. 응시 화면은 **쪽** 단위로 넘어가고(세트면 한 쪽에
   * 문항이 여럿) 해석 화면은 여전히 문항 단위라, 같은 번호가 두 화면에서 다른 것을
   * 가리키게 되었다. 「이 문항이 지금 보이는가」만 물으면 두 화면이 같은 판을 쓴다.
   */
  isHere: (q: Question) => boolean;
  /** 그중에서도 지금 짚고 있는 하나 — 낭독기에 「현재 단계」로 읽히는 자리 */
  isCurrent: (q: Question) => boolean;
  /** 이 문항을 채웠는가 — 응시 때는 「답했는가」, 해석 때는 「해석을 적었는가」 */
  isDone: (q: Question) => boolean;
  /** 지금 갈래에서 아직 열리지 않은 문항 — 점선 테두리로 세운다 */
  isLocked?: (q: Question) => boolean;
  /** 학생이 체크해 둔 문항인가 — 넘기지 않으면(해석 화면) 체크 표시와 그 수를 두지 않는다 */
  isMarked?: (q: Question) => boolean;
  onPick: (q: Question) => void;
  /** 판 아래 셈의 이름 — 「푼 문항」 · 「해석을 남긴 문항」 */
  doneLabel: string;
  doneVerb: string;
  /** 채우지 않은 문항의 이름 — 「안 푼 문항」 */
  leftLabel?: string;
  /** 판 맨 아래 안내 — 없으면 두지 않는다 */
  footnote?: string;
}) {
  /**
   * 셈은 **열린 문항만** 센다.
   *
   * 번호판에는 잠긴 문항까지 늘어놓는다 — 지금 풀 수 없는 것도 있다는 사실을 숨기지 않기
   * 위해서다. 그런데 「답한 문항 0 / 20」이라 적으면 셋트 4문항을 다 푼 아이도 한참 남은
   * 것으로 읽는다. 세는 것과 보이는 것은 다른 층이다.
   */
  const open = list.filter((q) => !isLocked(q));
  const doneCount = open.filter(isDone).length;
  const markCount = isMarked ? open.filter(isMarked).length : 0;

  return (
    <aside
      aria-label="문항 이동"
      className="order-1 border-b border-exam-line bg-exam-panel px-6 py-5 lg:order-3 lg:overflow-y-auto lg:border-b-0 lg:border-l lg:px-5 lg:py-7"
    >
      <p className="text-[12px] font-semibold tracking-[0.06em] text-exam-muted">문항 이동</p>

      <div className="mt-4 space-y-4">
        {/* 과목으로 가르지 않으면 묶음 하나에 전부 담긴다 — 아래 그리는 코드는 하나다 */}
        {(grouped
          ? subjects.flatMap((sub) => {
              const items = list.filter((q) => q.subject === sub.id);
              return items.length > 0 ? [{ label: sub.short, items }] : [];
            })
          : [{ label: null as string | null, items: list }]
        ).map((group) => (
          <div key={group.label ?? "all"}>
            {group.label && (
              <p className="mb-2 text-[11px] font-bold tracking-[0.06em] text-exam-muted">
                {group.label}
              </p>
            )}
            <ol className="flex flex-wrap gap-2">
              {group.items.map((q) => {
                const i = list.indexOf(q);
                const ok = isDone(q);
                const here = isHere(q);
                const current = isCurrent(q);
                const lockedHere = isLocked(q);
                const marked = !lockedHere && !!isMarked?.(q);
                const state = lockedHere
                  ? "회원가입 후 열림"
                  : (ok ? doneVerb : "아직 " + doneVerb.replace("함", "하지 않음")) +
                    (marked ? " · 체크함" : "");
                return (
                  <li key={q.id} className="relative">
                    <button
                      type="button"
                      onClick={() => onPick(q)}
                      aria-current={current ? "step" : undefined}
                      aria-label={`문항 ${i + 1} ${state}`}
                      title={`문항 ${i + 1} · ${kindLabel(q)} · ${state}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-[2px] border text-[13px] tabular-nums transition-colors ${
                        current ? "ring-2 ring-exam-text ring-offset-2 ring-offset-exam-panel" : ""
                      } ${
                        lockedHere
                          ? "border-dashed border-exam-line font-medium text-exam-muted/50 hover:bg-exam-raised"
                          : ok
                            ? /* 푼 문항 — 검정으로 칠해 한눈에 보이게 한다 */
                              "border-exam-text bg-exam-text font-bold text-white hover:bg-exam-text/85"
                            : here || current
                              ? /* 지금 쪽에 함께 서 있는 문항 — 테두리만 한 단 짙다 */
                                "border-exam-muted bg-exam-panel font-medium text-exam-muted hover:bg-exam-raised"
                              : /* 안 푼 문항 — 옅은 회색 */
                                "border-exam-line bg-exam-panel font-medium text-exam-muted/60 hover:bg-exam-raised"
                      }`}
                    >
                      {i + 1}
                    </button>
                    {marked && <MarkBadge className="absolute -top-1.5 -right-1.5" />}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>

      {/* 셈 — 견본 칸이 곧 범례다 */}
      <dl className="mt-6 space-y-2 border-t border-exam-line pt-4 text-[12px]">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="h-3.5 w-3.5 shrink-0 rounded-[2px] border border-exam-text bg-exam-text"
          />
          <dt className="flex-1 text-exam-muted">{doneLabel}</dt>
          <dd className="font-bold tabular-nums text-exam-text">{doneCount}</dd>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="h-3.5 w-3.5 shrink-0 rounded-[2px] border border-exam-line bg-exam-panel"
          />
          <dt className="flex-1 text-exam-muted">{leftLabel}</dt>
          <dd className="font-bold tabular-nums text-exam-text">{open.length - doneCount}</dd>
        </div>
        {isMarked && (
          <div className="flex items-center gap-2">
            <MarkBadge className="shrink-0" />
            <dt className="flex-1 text-exam-muted">체크한 문항</dt>
            <dd className="font-bold tabular-nums text-exam-text">{markCount}</dd>
          </div>
        )}
      </dl>

      {footnote && <p className="mt-4 text-[11px] leading-relaxed text-exam-muted">{footnote}</p>}
    </aside>
  );
}

const navBtn =
  "inline-flex h-9 min-w-[4.5rem] items-center justify-center gap-1 rounded-[2px] border px-4 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";
/** 하단 바의 작은 단추 — 이전 */
export const navGhost = `${navBtn} border-exam-line bg-exam-panel text-exam-text enabled:hover:bg-exam-raised`;
/** 하단 바의 작은 단추 — 다음 */
export const navPrimary = `${navBtn} border-soft-primary bg-soft-primary text-white enabled:hover:bg-soft-primary-dark`;

/**
 * 응시 화면의 하단 바 (2026-10-28 요청).
 *
 * 왼쪽 끝에 화면 설정(톱니바퀴 — 그 안 맨 아래에 「나가기」), 「이전 · 다음」은 작게 줄여 가운데에,
 * 「제출하기」는 같은 줄 오른쪽 끝 — 문항 이동판 칸(14rem)
 * 바로 아래에 그 칸 폭으로 선다. 이동판에서 남은 문항을 보고 그 아래에서 낸다. 제출이 따로 있어
 * 마지막 쪽에서도 「다음」은 이름이 바뀌지 않고 꺼질 뿐이다. 답한 수(「응답 5/11」)는 이동판 아래
 * 셈과 겹쳐 걷었다.
 */
/** 하단 바의 「4 / 11」 — 한 화면에 문항이 둘 이상 서면 「2–3 / 11」 */
export type PagePosition = { now: string; total: number };
export function pagePosition(order: Question[], screen: Question[] | null | undefined): PagePosition | null {
  if (!screen?.length) return null;
  const nums = screen.map((q) => order.indexOf(q) + 1).filter((n) => n > 0);
  if (!nums.length) return null;
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  return { now: lo === hi ? String(lo) : `${lo}–${hi}`, total: order.length };
}

export function PageNav({
  onPrev,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  next,
  submit,
  settings,
  position,
}: {
  onPrev: () => void;
  onNext: () => void;
  /** 이전 · 다음 사이에 적는 지금 자리 — 「4 / 11」. pagePosition()으로 만든다 */
  position?: PagePosition | null;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  /** 「다음」 자리에 대신 세울 단추 — 셋트를 다 푼 뒤의 「회원가입」 · 「창 닫기」 */
  next?: ReactNode;
  /** 오른쪽 끝의 단추 — 「제출하기」. 없으면 두지 않는다 */
  submit?: { label: string; onClick: () => void };
  /** 왼쪽 끝의 톱니바퀴(ExamSettings) — 없으면 두지 않는다 */
  settings?: ReactNode;
}) {
  return (
    <div className="shrink-0 border-t border-exam-line bg-exam-panel">
      <div className="relative mx-auto flex h-14 w-full max-w-[1600px] items-center justify-center gap-2 px-6 lg:px-10">
        {settings && (
          /* 넓은 화면에서는 왼쪽 끝에 붙인다 — 이전 · 다음은 그대로 가운데에 남는다 */
          <div className="mr-auto lg:absolute lg:inset-y-0 lg:left-0 lg:mr-0 lg:flex lg:items-center lg:px-6">
            {settings}
          </div>
        )}
        <button type="button" onClick={onPrev} disabled={prevDisabled} className={navGhost}>
          <ArrowRight className="h-3.5 w-3.5 rotate-180" />
          이전
        </button>
        {position && (
          <span
            aria-label={`문항 ${position.now} · 전체 ${position.total}문항`}
            className="min-w-[4.5rem] text-center text-[13px] tabular-nums text-exam-muted"
          >
            <b className="font-bold text-exam-text">{position.now}</b> / {position.total}
          </span>
        )}
        {next ?? (
          <button type="button" onClick={onNext} disabled={nextDisabled} className={navPrimary}>
            다음
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
        {submit && (
          /* 넓은 화면에서는 이동판 칸 아래에 붙인다 — 이전 · 다음은 그대로 가운데에 남는다 */
          <div className="ml-2 lg:absolute lg:inset-y-0 lg:right-0 lg:ml-0 lg:flex lg:w-56 lg:items-center lg:border-l lg:border-exam-line lg:px-5">
            <button type="button" onClick={submit.onClick} className={`${navPrimary} lg:w-full`}>
              {submit.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** 체크 표시 — 이동판의 번호 칸 귀퉁이와 판 아래 범례가 함께 쓴다 */
function MarkBadge({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none flex h-3.5 w-3.5 items-center justify-center rounded-full border border-exam-text bg-exam-panel text-exam-text ring-2 ring-exam-panel ${className}`}
    >
      <CheckIcon className="h-2.5 w-2.5" strokeWidth={3.5} />
    </span>
  );
}

/**
 * 문항 체크 단추 — 문항 번호 바로 위의 작은 단추. 다시 볼 문항에 표시해 둔다(2026-10-28 요청).
 *
 * 답과는 상관이 없다 — 풀었든 안 풀었든 체크할 수 있고, 제출할 때 따로 묻지 않는다. 문항이
 * 주인공이라 작게 둔다: 고딕 11px, 문항 칸의 위 여백 안에 들어가 발문을 밀어내지 않는다.
 * 처음에는 오른쪽 위에 두었다가 번호 위로 옮겼다(같은 날 요청) — 종이 시험지에서 번호 옆에
 * 표시하던 자리다.
 */
export function MarkToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      title={on ? "체크 풀기" : "다시 볼 문항으로 체크"}
      className={`absolute top-1 left-6 z-30 inline-flex h-[22px] items-center gap-1 rounded-[2px] border px-1.5 font-sans text-[11px] font-semibold transition-colors lg:top-2.5 lg:left-10 ${
        on
          ? "border-exam-text bg-exam-panel text-exam-text hover:bg-exam-raised"
          : "border-exam-line bg-exam-panel text-exam-muted hover:border-exam-muted hover:text-exam-text"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-3 w-3 items-center justify-center rounded-[2px] border ${
          on ? "border-exam-text bg-exam-text text-white" : "border-exam-muted/60 bg-exam-panel"
        }`}
      >
        {on && <CheckIcon className="h-2.5 w-2.5" strokeWidth={3.5} />}
      </span>
      체크
    </button>
  );
}

/* ───────────────────────── 화면 설정 ───────────────────────── */

/**
 * 글자 크기 — 하단 바 왼쪽의 톱니바퀴에서 고른다(2026-10-28 요청).
 *
 * 자료 칸과 문항 칸만 키운다(BriefPanel · ScreenColumn이 TextZoom을 읽는다). 문항 이동판 · 하단 바는
 * 그대로다 — 단추까지 커지면 문항 칸이 그만큼 좁아진다. 글자 크기를 칸마다 따로 적어 두었으므로
 * 낱낱이 고치지 않고 칸 안쪽을 통째로 확대(CSS zoom)한다. 칸의 폭 · 높이는 그대로라 화면 틀은 흔들리지 않는다.
 */
export const examTextScales = [
  { id: "base", label: "보통", zoom: 1 },
  { id: "large", label: "크게", zoom: 1.15 },
  { id: "xlarge", label: "아주 크게", zoom: 1.3 },
] as const;
export type ExamTextScale = (typeof examTextScales)[number]["id"];

const TextZoom = createContext(1);

/** 응시 화면이 자료 · 문항 칸을 감싸 글자 크기를 내려 보낸다 */
export function TextZoomProvider({
  scale,
  children,
}: {
  scale: ExamTextScale;
  children: ReactNode;
}) {
  const zoom = examTextScales.find((s) => s.id === scale)?.zoom ?? 1;
  return <TextZoom.Provider value={zoom}>{children}</TextZoom.Provider>;
}

/** 칸 안쪽에 거는 확대 — 보통이면 아무것도 걸지 않는다 */
function useZoomStyle(): CSSProperties | undefined {
  const zoom = useContext(TextZoom);
  return zoom === 1 ? undefined : { zoom };
}

/**
 * 바탕색 — 흰 종이와 눈이 덜 부신 미색 종이. 응시 존의 색 토큰을 응시 화면 안에서만 덮는다
 * (components/exam/skin.ts의 examPaper와 같은 방법). 머리 줄은 응시 존 레이아웃 몫이라 그대로 흰색이다.
 */
export const examPapers = [
  { id: "white", label: "흰색", swatch: "#ffffff", vars: undefined },
  {
    id: "cream",
    label: "미색",
    swatch: "#f8f4e8",
    vars: {
      "--color-exam-bg": "#f8f4e8",
      "--color-exam-panel": "#f8f4e8",
      "--color-exam-raised": "#efe9d8",
    } as CSSProperties,
  },
] as const;
export type ExamPaper = (typeof examPapers)[number]["id"];

export const paperStyle = (paper: ExamPaper): CSSProperties | undefined =>
  examPapers.find((p) => p.id === paper)?.vars;

/** 응시 화면이 들고 있는 설정 — 창을 닫으면 처음으로 돌아간다 */
export function useExamView() {
  const [scale, setScale] = useState<ExamTextScale>("base");
  const [paper, setPaper] = useState<ExamPaper>("white");
  const [open, setOpen] = useState(false);
  return { scale, setScale, paper, setPaper, open, setOpen };
}

const settingChoice = (on: boolean) =>
  `inline-flex h-9 items-center justify-center gap-1.5 rounded-[2px] border text-[12px] font-semibold transition-colors ${
    on
      ? "border-exam-text bg-exam-text text-white"
      : "border-exam-line bg-exam-panel text-exam-text hover:bg-exam-raised"
  }`;

/**
 * 하단 바 왼쪽 끝의 톱니바퀴와 그 위로 열리는 설정 창(2026-10-28 요청).
 *
 * 글자 크기 · 바탕색을 고르고, 맨 아래에 「나가기」가 있다. 머리 오른쪽 끝에 있던 「나가기」를 이리로
 * 옮겼다. 누르면 예전처럼 나갈지 묻는 창이 뜬다(ESC도 같다 — lib/fullscreen.ts). 창 밖을 누르면 닫힌다.
 */
export function ExamSettings({
  open,
  onOpenChange,
  scale,
  onScale,
  paper,
  onPaper,
  onExit = askExamExit,
  exitLabel = "나가기",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scale: ExamTextScale;
  onScale: (scale: ExamTextScale) => void;
  paper: ExamPaper;
  onPaper: (paper: ExamPaper) => void;
  /** 「나가기」 — 넘기지 않으면 응시 화면에 나갈지 묻는 신호를 보낸다 */
  onExit?: () => void;
  /** 맨 아래 단추의 이름 — 해석 화면은 「나중에 이어서 하기」 */
  exitLabel?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onOpenChange);
  useEffect(() => {
    close.current = onOpenChange;
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) close.current(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        aria-label="화면 설정"
        title="화면 설정"
        className={`flex h-9 w-9 items-center justify-center rounded-[2px] border transition-colors ${
          open
            ? "border-exam-text bg-exam-raised text-exam-text"
            : "border-exam-line bg-exam-panel text-exam-muted hover:bg-exam-raised hover:text-exam-text"
        }`}
      >
        <GearIcon className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="화면 설정"
          className="absolute bottom-full left-0 z-50 mb-2 w-64 rounded-[2px] border border-exam-line bg-exam-panel p-4 shadow-[0_8px_24px_rgba(26,34,66,0.14)]"
        >
          <p className="text-[13px] font-bold text-exam-text">화면 설정</p>

          <fieldset className="mt-3.5">
            <legend className="text-[12px] text-exam-muted">글자 크기</legend>
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {examTextScales.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={scale === s.id}
                  onClick={() => onScale(s.id)}
                  className={settingChoice(scale === s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-3.5">
            <legend className="text-[12px] text-exam-muted">바탕색</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-1">
              {examPapers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={paper === p.id}
                  onClick={() => onPaper(p.id)}
                  className={settingChoice(paper === p.id)}
                >
                  <span
                    aria-hidden
                    className="h-3 w-3 rounded-[2px] border border-exam-line"
                    style={{ background: p.swatch }}
                  />
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-4 border-t border-exam-line pt-3">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onExit();
              }}
              className="inline-flex h-9 w-full items-center justify-center rounded-[2px] border border-exam-line bg-exam-panel text-[13px] font-semibold text-exam-text transition-colors hover:bg-exam-raised"
            >
              {exitLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── 응시 전 안내 ───────────────────────── */

/**
 * 응시 전 표지 — 셋트 창과 같은 시험지 표지(components/exam/ExamCover.tsx)를 쓴다.
 *
 * 가입 전에 본 종이와 가입한 뒤 받는 종이가 다르면, 아이는 같은 검사를 두 번 처음 보는
 * 셈이 된다. 다른 것은 인적사항 표뿐이다 — 셋트 창은 아직 적을 것이 없어 표를 세우지 않고,
 * 여기서는 학년 · 이름 · 접속코드가 실제로 채워진다. 응시 과목도 고르는 것이 아니라
 * **정해진 것**이라 읽기만 한다.
 *
 * ── 교시 ──
 * 유료 진단은 과목마다 따로 들어가므로 과목 차례가 곧 교시다(국어 제1교시 · 수학 제2교시 …).
 * 무료 진단은 20문항을 한 번에 보는 한 교시짜리 시험이라 언제나 제1교시다.
 *
 * ── 회차 ──
 * 표지 첫 줄의 해 · 분기는 **접수 기록**에서 읽는다. 회차 설정의 이름(roundLabel)은 관리자가
 * 손으로 적는 글이라 「2026학년도 1회차(26A)」처럼 표지에 그대로 앉히기 어려운 꼴이 온다.
 * 접수한 것이 없으면(시연 계정) 회차 설정의 이름으로 물러선다.
 */
function StartGate({
  scope,
  studentId,
  title,
  note,
  onStart,
}: {
  scope: ExamScope;
  studentId: string;
  title: string;
  /** 무료 진단처럼 과목이 섞인 판에서 무엇을 어떻게 푸는지 한 줄 더 적는다 */
  note?: string | null;
  onStart: () => void;
}) {
  const hydrated = useHydrated();
  const roster = useRoster();
  const student = hydrated ? (roster.find((r) => r.id === studentId) ?? null) : null;

  /* 가장 최근에 접수한 평가 — 표지의 해 · 분기와 학년이 여기서 온다 */
  const { applied, season } = useApplied(studentId);
  const grade = applied ? trackOf(applied.track).grades : (student?.grade ?? "-");

  return (
    <StartCover
      subject={scope.kind === "free" ? null : scope.subject}
      title={title}
      season={season}
      grade={grade}
      student={student ? { name: student.name, code: formatCode(student.code) } : null}
      note={note}
      onStart={onStart}
    />
  );
}

/**
 * 표지를 그리는 쪽 — 값만 받는다. 디자인 보기(/design2/exam/session/cover)가 예시 학생을 적어 넘긴다.
 */
export function StartCover({
  subject,
  title,
  season,
  grade,
  student,
  note,
  onStart,
}: {
  /** 유료 진단의 과목 — 무료 진단이면 null */
  subject: SubjectId | null;
  title: string;
  /** 「2026학년도 4분기」 */
  season: string;
  grade: string;
  /** 이름과 접속코드(「S8QN-4TKD」) — 아직 읽지 못했으면 null */
  student: { name: string; code: string } | null;
  note?: string | null;
  onStart: () => void;
}) {
  const free = subject === null;
  /* 과목마다 따로 들어가는 유료 진단은 과목 차례가 곧 교시다 */
  const period = free ? 1 : subjects.findIndex((x) => x.id === subject) + 1;

  return (
    <div className="container-x flex min-h-full items-start justify-center py-8">
      <div className="w-full max-w-[900px]">
        <ExamCover
          badge={`제${period}교시`}
          headline={`${season} 모두의재능 진단 ${free ? "무료" : title} 문항지`}
          title={assessment.name}
          watermark={watermarkOf(season)}
          notice="(이 면의 인적사항이 맞는지 확인한 뒤 아래 버튼을 눌러 시작해 주세요. 시작하면 전체화면으로 바뀌고 제한 시간이 흐르기 시작합니다.)"
          groups={[
            {
              id: "grade",
              cells: [
                { kind: "label", text: "학년" },
                { kind: "value", key: "g", text: grade, width: "sm:min-w-[6.5rem]" },
              ],
            },
            {
              id: "who",
              cells: [
                { kind: "label", text: "이름" },
                {
                  kind: "value",
                  key: "name",
                  text: student?.name ?? "-",
                  muted: !student,
                  /* 이름은 두 자에서 다섯 자까지 온다 — 넉넉히 잡되 넘치면 칸이 넓어진다 */
                  width: "sm:min-w-[6.5rem]",
                },
                { kind: "label", text: "ID" },
                {
                  kind: "value",
                  key: "id",
                  text: student?.code ?? "-",
                  muted: !student,
                  width: "sm:min-w-[8.5rem]",
                },
              ],
            },
            {
              id: "subject",
              cells: [
                /* 무료 진단은 과목을 고르는 시험이 아니라 셋을 한 판으로 보는 시험이다.
                   그 줄이 말해야 하는 것은 **지금 무료로 보고 있다**는 것 하나라, 과목 칸
                   (국어·수학·과학)을 세우지 않고 「무료 응시」 한 칸만 둔다 */
                { kind: "label", text: free ? "무료 응시" : "응시 과목" },
                /* 고르는 칸이 아니다 — 무엇을 보는지 적어 둘 뿐이다 */
                ...(free
                  ? []
                  : subjects.map((x) => ({
                      kind: "value" as const,
                      key: x.id,
                      text: x.short,
                      on: subject === x.id,
                    }))),
              ],
            },
          ]}
          action={
            <button
              type="button"
              onClick={onStart}
              className={`${btnPrimary} px-7 py-3.5 text-[15px]`}
            >
              진단 시작
              <ArrowRight className="h-4 w-4" />
            </button>
          }
        />

        {/* ── 종이 바깥 ──
            표지에 적을 것을 줄였다. 문항 수 · 제한 시간 · 자동 제출 · 해석 단계 · 전체화면
            같은 규칙은 이미 진단 안내(/exam/info)와 응시 규정 띠가 말하고 있고, 시작
            단추 앞에 여섯 줄을 세우면 아이는 그것을 읽지 않고 넘긴다. 여기 남기는 것은
            **누르기 전에 알아야 되돌릴 수 없는 것** 둘뿐이다 */}
        <ul className="mt-6 space-y-2 text-center text-[13px] leading-relaxed text-exam-muted">
          {note && <li>· {note}</li>}
          <li>· 답을 고르지 않아도 다음 문항으로 넘어갈 수 있습니다.</li>
          <li>· 중간에 나가면 이번 응시 기회가 사라집니다.</li>
        </ul>
      </div>
    </div>
  );
}

/* ───────────────────────── 제출 후 해석 작성 ───────────────────────── */

/** 해석 화면이 읽고 고치는 것 — 실제 응시 판(Sheet)이 그대로 맞고, 디자인 보기는 값을 적어 넘긴다 */
export type ReflectionSheet = Pick<
  Sheet,
  | "title"
  | "list"
  | "screens"
  | "grouped"
  | "answers"
  | "marks"
  | "reflections"
  | "reflectionPicks"
  | "reflect"
  | "pick"
  | "finish"
>;

/** 화면 설정(글자 크기 · 바탕색 · 설정 창 열림) — useExamView가 돌려주는 것 */
export type ExamView = ReturnType<typeof useExamView>;

/**
 * 제출 후 해석 작성.
 *
 * 응시 화면과 같은 틀을 쓴다 — 왼쪽에 자료, 가운데에 문항, 오른쪽에 이동판. 다른
 * 화면으로 옮겨 가면 아이는 시험이 한 번 더 시작되는 줄 알고, 방금 무엇을 보고 답했는지
 * 다시 찾아야 한다. 지문이 그대로 옆에 있어야 "그때 무엇을 보고 그렇게 생각했는지"를
 * 쓸 수 있다.
 *
 * 답안은 이미 제출되어 고칠 수 없다. 고른 보기는 그대로 보여 주되 입력은 잠그고,
 * 그 아래에 칸 하나가 새로 열린다 — 왜 그 답을 골랐는지.
 *
 * 정답은 알려 주지 않는다. 맞았는지 틀렸는지를 먼저 알려 주면 아이는 자기 생각을 적는
 * 대신 오답 노트를 쓴다. 여기서 받고 싶은 것은 채점 결과가 아니라 그때의 생각이다.
 */
/**
 * 제출 후 해석 작성.
 *
 * 응시 화면과 **같은 틀**을 쓴다 — 왼쪽에 자료, 가운데에 문항, 오른쪽에 이동판. 다른
 * 화면으로 옮겨 가면 아이는 시험이 한 번 더 시작되는 줄 알고, 방금 무엇을 보고 답했는지
 * 다시 찾아야 한다. 지문이 그대로 옆에 있어야 「그때 무엇을 보고 그렇게 생각했는지」를
 * 쓸 수 있다.
 *
 * 넘기는 단위도 응시 때와 같은 **화면**이다. 세트면 자료 하나를 나눠 읽는 문항 넷이 함께
 * 서고, 그 아래로 해석 칸이 넷 붙는다 — 한 자료를 읽은 기억이 남아 있는 동안 넷을 한
 * 번에 되짚는 것이 문항마다 화면을 갈아 끼우는 것보다 쉽다.
 *
 * 답안은 이미 제출되어 고칠 수 없다. 문항과 고른 답은 응시 때 모양 그대로 두되 칸을
 * 잠그고(fieldset disabled), **문항 바로 아래**에 칸 하나가 새로 열린다 — 왜 그 답을
 * 골랐는지.
 *
 * 정답은 알려 주지 않는다. 맞았는지 틀렸는지를 먼저 알려 주면 아이는 자기 생각을 적는
 * 대신 오답 노트를 쓴다. 여기서 받고 싶은 것은 채점 결과가 아니라 그때의 생각이다.
 *
 * ── 응시 화면과 맞춤 (2026-10-28 요청) ──
 * 세 칸 · 문항 이동판 · 하단 바(왼쪽 톱니바퀴 · 가운데 이전 · 다음 · 오른쪽 「해석 제출하기」)가
 * 응시 때와 같다. 설정도 응시 때 고른 글자 크기 · 바탕색을 그대로 이어받는다. 다른 것은 셋 —
 * 낸 답이 잠겨 있고 그 아래 해석 칸이 붙는다, 이동판이 「해석을 남긴 문항」을 센다(응시 때 체크한
 * 표시는 그대로 보여, 다시 보려던 문항을 찾아 쓸 수 있다), 설정 창 맨 아래가 「나가기」가 아니라
 * 「나중에 이어서 하기」다 — 해석은 저장되어 있어 나가도 잃는 것이 없다.
 *
 * 예전 머리의 띠(「제출 완료 · 해석 작성 (선택)」 · 「작성 0 / 11」)와 하단 바 왼쪽의 남은 수
 * 안내는 걷었다 — 응시 화면에 없는 줄이고, 같은 수를 이동판 아래가 센다.
 */
export function ReflectionStep({
  sheet,
  watermark,
  onLater,
  view,
  initialIndex = 0,
  renderBlock,
  isDone,
  blockAt = "below",
}: {
  sheet: ReflectionSheet;
  /** 응시 때와 같은 문항이다 — 같은 워터마크가 겹친다 */
  watermark: string;
  onLater: () => void;
  view: ExamView;
  /** 처음 펼 화면의 차례 — 디자인 보기가 상태마다 다른 문항을 연다 */
  initialIndex?: number;
  /** 문항 아래 칸을 바꿔 그린다 — design9의 「세 물음」 시안. 넘기지 않으면 지금의 해석 칸이다 */
  renderBlock?: (q: Question) => React.ReactNode;
  /** 이동판이 「작성함」으로 칠할 문항 — renderBlock과 함께 넘긴다 */
  isDone?: (q: Question) => boolean;
  /**
   * 해석 칸을 둘 자리 — below: 문항 바로 아래(지금), bottom: 자료 · 문항 두 칸 너비로 하단 바 위에
   * 붙박아 둔다. bottom이면 위의 자료 · 문항만 스크롤된다(design9 「세 물음」, 2026-12-04 요청)
   */
  blockAt?: "below" | "bottom";
}) {
  /* 응시 때와 같은 차례·같은 번호로 되짚는다 — 판이 열지 않은 문항은 풀지 않았으므로 없다 */
  const order = sheet.list;
  const screens = sheet.screens;
  const [index, setIndex] = useState(initialIndex);

  const screen = screens[Math.min(index, screens.length - 1)];
  const question = screen[0];
  const isLast = index >= screens.length - 1;

  /* 고르기만 해도, 쓰기만 해도, 둘 다 해도 된다. 쓰기가 어려운 것과 할 말이 없는
     것은 다른데, 글만 받으면 둘이 똑같이 빈칸으로 남는다. */
  const written = (q: Question) =>
    Boolean(sheet.reflectionPicks[q.id]) || (sheet.reflections[q.id] ?? "").trim().length >= 5;

  const bottom = blockAt === "bottom";
  const columns = (
        <TextZoomProvider scale={view.scale}>
          <BriefPanel
            brief={question.brief}
            range={setRange(order, question)}
            watermark={watermark}
          />

          <ScreenColumn
            order={order}
            screen={screen}
            watermark={watermark}
            renderQuestion={(q) => (
              <div key={q.id}>
                {/* 문항과 낸 답 — 응시 때와 같은 모양, 다만 잠겨 있다.
                    fieldset의 disabled 하나로 안의 칸이 모두 잠긴다. 잠긴 모양을 따로
                    그리지 않는 까닭은, 그리는 순간 아이가 아까 본 시험지와 다른 것이
                    되기 때문이다 */}
                <fieldset disabled className="block [&_label]:cursor-default">
                  <QuestionBody
                    q={q}
                    num={order.indexOf(q) + 1}
                    value={sheet.answers[q.id]}
                    onAnswer={() => {}}
                    watermark={watermark}
                  />
                </fieldset>

                {bottom ? null : renderBlock ? renderBlock(q) : <ReflectionBlock sheet={sheet} q={q} />}
              </div>
            )}
          />
        </TextZoomProvider>
  );

  return (
    <div
      className="flex h-[calc(100dvh-4rem)] flex-col overflow-hidden bg-exam-bg"
      style={paperStyle(view.paper)}
    >
      {/* 본문 — 좌: 자료(보기) / 가운데: 문항과 그 아래 해석 / 우: 문항 이동판 */}
      {bottom ? (
        /* 자료 · 문항은 위에서 스크롤되고, 해석 칸은 두 칸 너비로 아래에 붙박인다 */
        <div className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_14rem] lg:overflow-hidden">
          <div className="flex min-h-0 flex-col lg:overflow-hidden">
            <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:overflow-hidden">
              {columns}
            </div>
            <div className="shrink-0 border-t border-exam-line">
              {screen.map((q) => (
                <div key={q.id}>{renderBlock ? renderBlock(q) : <ReflectionBlock sheet={sheet} q={q} />}</div>
              ))}
            </div>
          </div>
          <QuestionPad
            list={order}
            grouped={sheet.grouped}
            isHere={(q) => screen.includes(q)}
            isCurrent={(q) => q.id === question.id}
            isDone={isDone ?? written}
            isMarked={(q) => sheet.marks.includes(q.id)}
            onPick={(q) => setIndex(screens.findIndex((sc) => sc.includes(q)))}
            doneLabel="해석을 남긴 문항"
            doneVerb="작성함"
          />
          </div>
      ) : (
        <div className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_14rem] lg:overflow-hidden">
          {columns}
          <QuestionPad
            list={order}
            grouped={sheet.grouped}
            isHere={(q) => screen.includes(q)}
            isCurrent={(q) => q.id === question.id}
            isDone={isDone ?? written}
            isMarked={(q) => sheet.marks.includes(q.id)}
            onPick={(q) => setIndex(screens.findIndex((sc) => sc.includes(q)))}
            doneLabel="해석을 남긴 문항"
            doneVerb="작성함"
          />
          </div>
      )}

      {/* 하단 바 — 응시 화면과 같다. 「나중에 이어서 하기」는 톱니바퀴 안 맨 아래에 있다 */}
      <PageNav
        onPrev={() => setIndex((i) => Math.max(0, i - 1))}
        prevDisabled={index === 0}
        onNext={() => setIndex((i) => Math.min(screens.length - 1, i + 1))}
        nextDisabled={isLast}
        position={pagePosition(order, screen)}
        submit={{
          label: "해석 제출하기",
          onClick: async () => {
            await leaveFullscreen();
            sheet.finish();
          },
        }}
        settings={
          <ExamSettings
            open={view.open}
            onOpenChange={view.setOpen}
            scale={view.scale}
            onScale={view.setScale}
            paper={view.paper}
            onPaper={view.setPaper}
            onExit={onLater}
            exitLabel="나중에 이어서 하기"
          />
        }
      />
    </div>
  );
}

/**
 * 문항 바로 아래에 열리는 해석 칸.
 *
 * 문항과 한 덩이로 붙인다. 예전에는 문항을 지나 한참 아래에 따로 있어, 아이가 무엇에
 * 대해 쓰는 중인지 화면을 올려 확인해야 했다.
 *
 * 까닭은 세로로 쌓은 라디오 목록 대신 **알약**으로 눕혔다. 여섯 줄이 세로로 서면 문항
 * 하나가 한 화면을 먹고, 세트에서 문항 넷이 함께 서는 판에서는 해석 칸만으로 화면이
 * 가득 찬다.
 */
function ReflectionBlock({ sheet, q }: { sheet: ReflectionSheet; q: Question }) {
  const value = sheet.answers[q.id];
  const picked = q.type === "choice" && typeof value === "number" ? value : null;
  const essayText = q.type === "essay" ? answerText(q, value) : "";
  const blank = q.type === "choice" ? picked === null : essayText.length === 0;
  const text = sheet.reflections[q.id] ?? "";
  /* 물음이 셋으로 갈린다 — 못 낸 답 / 고른 답 / 쓴 답 */
  const kind = blank ? "blank" : q.type === "choice" ? "choice" : "essay";
  const reasons = reflectionReasons[kind];
  const pick = sheet.reflectionPicks[q.id];
  const done = Boolean(pick) || text.trim().length >= 5;

  return (
    /* 시험지 글꼴로 적는다.
       고를 까닭도 「내가 쓴 글」도 문항·보기와 같은 자리에 선 글이다. 여기만 고딕으로 두면
       시험지 한 장 안에서 아래쪽만 화면 말투로 바뀌어, 해석이 시험에 딸린 설문처럼 읽힌다.
       상태 딱지(작성함)만 고딕으로 남긴다 — 그것은 글이 아니라 화면이 하는 말이다
       (서술형 자수 표시와 같은 규칙).
       relative는 숨긴 이름표(sr-only)를 이 칸에 붙잡아 둔다 — 없으면 문서 맨 위를 기준으로
       놓여, 해석 칸이 화면 아래로 길어질 때 응시 화면 바깥에 스크롤이 생긴다. */
    <section className="font-myeongjo relative border-t border-exam-line bg-exam-panel px-6 py-6 lg:px-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[14px] font-bold text-exam-text">
          {blank
            ? "왜 풀지 못했는지 알려 주세요"
            : picked !== null
              ? `${picked + 1}번을 고른 이유를 알려 주세요`
              : q.upload
                ? "왜 그렇게 답했는지 알려 주세요"
                : "왜 그렇게 썼는지 알려 주세요"}
        </p>
        <span
          className={`font-sans text-[11.5px] font-bold ${
            done ? "text-emerald-700" : "text-exam-muted"
          }`}
        >
          {done ? "작성함" : "선택 · 비워 두어도 됩니다"}
        </span>
      </div>

      {/* 같은 것을 다시 누르면 지워진다 — 잘못 골랐을 때 되돌릴 길이 없으면
          아이는 거기서 멈춘다 */}
      <div className="mt-3 flex flex-wrap gap-2">
        {reasons.map((r) => {
          const on = pick === r.id;
          return (
            <button
              key={r.id}
              type="button"
              aria-pressed={on}
              onClick={() => sheet.pick(q, on ? null : r.id)}
              className={`rounded-full border px-3.5 py-2 text-left text-[13px] leading-[1.5] transition-colors ${
                on
                  ? "border-exam-text bg-exam-text font-semibold text-white"
                  : "border-exam-line bg-white text-exam-text/90 hover:border-exam-muted hover:bg-exam-raised"
              }`}
            >
              {r.text}
            </button>
          );
        })}
      </div>

      <label htmlFor={`ref-${q.id}`} className="sr-only">
        {order0(sheet, q)}번 문항에 더 하고 싶은 말
      </label>
      <textarea
        id={`ref-${q.id}`}
        rows={2}
        value={text}
        onChange={(e) => sheet.reflect(q, e.target.value)}
        placeholder={
          blank
            ? "더 하고 싶은 말 (예: 표에서 무엇을 빼야 하는지 몰랐어요)"
            : "더 하고 싶은 말 (안 써도 괜찮아요)"
        }
        className="mt-3 w-full rounded-[2px] border border-exam-line bg-white px-3.5 py-2.5 text-[14px] leading-[1.8] text-exam-text outline-none transition-colors placeholder:text-exam-muted/60 focus:border-exam-text"
      />
      <p className="mt-2 text-[12px] text-exam-muted">
        맞고 틀리고를 보는 칸이 아닙니다. 점수에 반영되지 않습니다.
      </p>
    </section>
  );
}

/** 낭독기에 읽히는 문항 번호 */
function order0(sheet: ReflectionSheet, q: Question) {
  return sheet.list.indexOf(q) + 1;
}

/* ───────────────────────── 다이얼로그 ───────────────────────── */

export function SubmitDialog({
  subjectName,
  unanswered,
  onCancel,
  onConfirm,
}: {
  subjectName: string;
  unanswered: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-exam-text/40 p-5"
    >
      <div className="w-full max-w-md rounded-[2px] border border-exam-line bg-exam-panel p-7">
        <p className={eyebrow}>제출 확인</p>
        <h2 id="submit-title" className="mt-3 text-[20px] font-black text-exam-text">
          {subjectName} 답안을 제출할까요?
        </h2>

        {/* 색면을 깔지 않는다. 아이가 제출을 앞두고 보는 마지막 화면이라,
            노란 상자가 서면 「잘못했다」로 읽힌다. 답을 비운 것은 잘못이 아니다. */}
        {unanswered > 0 ? (
          <p className="mt-4 border-t border-exam-line pt-4 text-[13px] leading-relaxed text-exam-muted">
            아직 <b className="text-exam-text">{unanswered}문항</b>에 답하지 않았습니다. 그대로
            제출해도 되며, 제출 후 <b className="text-exam-text">왜 풀지 못했는지</b>를 적는 단계가
            이어집니다.
          </p>
        ) : (
          <p className="mt-4 border-t border-exam-line pt-4 text-[13px] leading-relaxed text-exam-muted">
            모든 문항에 답했습니다. 제출 후에는 답안을 수정할 수 없습니다.
          </p>
        )}

        <div className="mt-7 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancel} className={btnGhost}>
            더 풀기
          </button>
          <button type="button" onClick={onConfirm} className={btnPrimary}>
            제출하기
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 해석을 지금 쓸지 묻는 창 — 답안을 낸 바로 다음 자리.
 *
 * 두 걸음이다. 먼저 묻고, 「나중에」를 누르면 **한 번만** 더 권한다. 두 번 묻는 까닭은
 * 해석이 이 진단의 절반이라서다 — 같은 점수를 받은 두 아이를 가르는 것이 문항을 푼
 * 결과가 아니라 그때 무슨 생각을 했느냐이고, 그 기록이 없으면 리포트는 점수표가 된다.
 * 그러나 세 번 묻지는 않는다. 아이가 지금 못 쓰겠다고 하면 그럴 까닭이 있고, 자리는
 * 없어지지 않는다.
 *
 * 색면을 깔지 않는다. 시험을 막 끝낸 아이가 보는 화면이라 노란 상자가 서면 「잘못했다」로
 * 읽힌다. 해석을 미루는 것은 잘못이 아니다.
 */
export function ReflectAskDialog({
  onDo,
  onLater,
  again = false,
}: {
  onDo: () => void;
  onLater: () => void;
  /** 처음부터 「한 번만 더 여쭙습니다」로 연다 — 디자인 보기가 「안 하기」를 누른 뒤를 굳힐 때 */
  again?: boolean;
}) {
  const [pressed, setPressed] = useState(again);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reflect-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-exam-text/40 p-5"
    >
      <div className="w-full max-w-md rounded-[2px] border border-exam-line bg-exam-panel p-7">
        <p className={eyebrow}>{pressed ? "한 번만 더 여쭙습니다" : "제출 완료"}</p>

        {pressed ? (
          <>
            <h2 id="reflect-title" className="mt-3 text-[20px] font-black leading-[1.45] text-exam-text">
              해석을 남기지 않으면 진단이 덜 정확해집니다
            </h2>
            <div className="mt-4 space-y-3 border-t border-exam-line pt-4 text-[13px] leading-[1.85] text-exam-muted">
              <p>
                같은 점수를 받은 두 아이를 가르는 것은 <b className="text-exam-text">그때 무슨
                생각을 했는가</b>입니다. 자료에서 찾아 고른 아이와 남은 것을 고른 아이는 점수가
                같아도 읽는 방법이 다릅니다. 해석이 비면 전문가가 그 차이를 볼 근거가 없어,
                리포트가 점수표에 가까워집니다.
              </p>
              <p>
                정확한 진단을 위해 지금 진행해 주시길 권합니다. 지금 어렵다면 진단 현황의{" "}
                <b className="text-exam-text">「해석 작성」</b>에서 나중에 이어서 쓰셔도 됩니다 —
                기다렸다가 함께 읽습니다.
              </p>
            </div>
            <div className="mt-7 grid grid-cols-2 gap-2">
              <button type="button" onClick={onLater} className={btnGhost}>
                나중에 하기
              </button>
              <button type="button" onClick={onDo} className={btnPrimary}>
                지금 하기
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="reflect-title" className="mt-3 text-[20px] font-black leading-[1.45] text-exam-text">
              답안을 냈습니다. 이어서 해석을 쓸까요?
            </h2>
            <p className="mt-4 border-t border-exam-line pt-4 text-[13px] leading-[1.85] text-exam-muted">
              문항마다 <b className="text-exam-text">왜 그렇게 답했는지</b> 한 줄씩 남기는
              자리입니다. 맞고 틀리고를 보는 것이 아니고 점수에도 반영되지 않습니다. 가까운
              것을 고르기만 해도 되고, 5분이면 끝납니다.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setPressed(true)} className={btnGhost}>
                안 하기
              </button>
              <button type="button" onClick={onDo} className={btnPrimary}>
                지금 하기
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * 응시에서 나갈지 묻는 창 — 머리의 「나가기」 · ESC · 전체화면 해제가 모두 이 창을 연다.
 *
 * 나가는 것은 곧 이번 응시를 그만두는 것이라, 무엇을 잃는지를 창이 먼저 말한다.
 * 디자인 보기(/design/exam/session/…)도 이 창을 그대로 쓴다.
 */
export function ForfeitDialog({
  subjectName,
  remain,
  onCancel,
  onConfirm,
}: {
  subjectName: string;
  remain: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forfeit-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-exam-text/40 p-5"
    >
      <div className="w-full max-w-md rounded-[2px] border border-rose-300 bg-exam-panel p-7">
        <p className={eyebrow}>경고 · 되돌릴 수 없음</p>
        <h2 id="forfeit-title" className="mt-3 text-[20px] font-black text-exam-text">
          {subjectName} 응시에서 나갈까요?
        </h2>
        <p className="mt-3 text-[13px] leading-relaxed text-exam-muted">
          아직 <b className="tabular-nums text-exam-text">{remain}</b> 남았습니다. 지금 나가지 않고
          계속 풀 수 있습니다.
        </p>
        <ul className="mt-5 space-y-2 border-t border-exam-line pt-5 text-[13px] leading-relaxed text-exam-muted">
          <li>
            · 이 과목의 응시 기회가 <b className="text-rose-600">사라집니다.</b>
          </li>
          <li>· 지금까지 선택하거나 작성한 답안은 저장되지 않습니다.</li>
          <li>· 세 과목을 모두 제출해야 결과 리포트가 발행됩니다.</li>
        </ul>
        <div className="mt-7 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancel} className={btnPrimary}>
            계속 응시하기
          </button>
          <button type="button" onClick={onConfirm} className={btnDanger}>
            나가기
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── 결과 화면 ───────────────────────── */

function Result({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-x py-16 md:py-24">
      <div className={`mx-auto max-w-xl p-8 text-center md:p-12 ${panel}`}>{children}</div>
    </div>
  );
}

/**
 * 응시 창을 닫는다.
 *
 * 응시는 따로 띄운 창에서 본다(lib/popup.ts examWindow). 다 보았거나 도중에 나간 뒤에 할 일은
 * 이 창을 닫는 것이지 여기서 다른 화면으로 옮겨 가는 것이 아니다 — 원래 창의 「내 진단」이
 * 그 결과를 이미 받아 두었다. 주소를 직접 열어 본 경우에는 창이 닫히지 않으므로 그때만
 * 「내 진단」(/student/exams)으로 보낸다.
 */
function useCloseExam() {
  const router = useRouter();
  return async () => {
    await leaveFullscreen();
    window.close();
    window.setTimeout(() => {
      if (!window.closed) router.push("/student/exams");
    }, 200);
  };
}

/**
 * 응시를 마친 자리.
 *
 * 해석을 남긴 사람과 미룬 사람에게 다른 말을 한다. 미룬 사람에게 「모두 저장되었습니다」라고
 * 하면 할 일이 끝난 것으로 읽혀, 평가 판에 남아 있는 「해석 작성」이 왜 켜져 있는지 알 수 없다.
 */
export function Submitted({
  title,
  pending = false,
  onReflect,
}: {
  title: string;
  /** 해석을 아직 남기지 않았다 */
  pending?: boolean;
  onReflect?: () => void;
}) {
  const close = useCloseExam();
  return (
    <Result>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-exam-line text-exam-text">
        <CheckIcon className="h-7 w-7" />
      </span>
      <h1 className="mt-6 text-[24px] font-black text-exam-text">{title} 응시가 끝났습니다</h1>
      {pending ? (
        <p className="mt-3 text-[14px] leading-relaxed text-exam-muted">
          답안이 저장되었습니다. <b className="text-exam-text">해석은 아직 비어 있습니다</b> —
          진단 현황의 「해석 작성」에서 언제든 이어서 쓸 수 있고, 적을수록 진단이 정확해집니다.
        </p>
      ) : (
        <p className="mt-3 text-[14px] leading-relaxed text-exam-muted">
          답안과 해석이 모두 저장되었습니다. 이 창을 닫으면 진단 현황 화면에서 제출 상태가
          갱신됩니다.
        </p>
      )}
      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
        {pending && onReflect && (
          <button type="button" onClick={onReflect} className={btnPrimary}>
            지금 해석 쓰기
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
        <button type="button" onClick={close} className={pending && onReflect ? btnGhost : btnPrimary}>
          창 닫기
        </button>
      </div>
    </Result>
  );
}

function Forfeited({ sheet }: { sheet: Sheet }) {
  const close = useCloseExam();
  return (
    <ForfeitedPanel
      title={sheet.title}
      attemptsLeft={sheet.attemptsLeft}
      onRestart={() => sheet.restart()}
      onClose={close}
    />
  );
}

/** 응시에서 나간 뒤의 화면 — 디자인 보기(/design/exam/session/…)도 이 조각을 그대로 쓴다 */
export function ForfeitedPanel({
  title,
  attemptsLeft,
  onRestart,
  onClose,
}: {
  /** 「수학」 · 「무료 진단」 */
  title: string;
  attemptsLeft: number;
  onRestart: () => void;
  onClose: () => void;
}) {
  return (
    <Result>
      <p className={eyebrow}>응시 중단</p>
      <h1 className="mt-3 text-[24px] font-black text-exam-text">{title} 응시에서 나갔습니다</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-exam-muted">
        이번 응시 기회를 썼습니다. 남은 기회는{" "}
        <b className="tabular-nums text-rose-600">{attemptsLeft}회</b>입니다.
      </p>
      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
        {attemptsLeft > 0 && (
          <button type="button" onClick={onRestart} className={btnGhost}>
            남은 기회로 다시 응시
          </button>
        )}
        {/* 나간 뒤에 할 일은 이 창을 닫는 것이다 — 원래 창의 응시 현황이 이미 갱신되어 있다 */}
        <button type="button" onClick={onClose} className={btnPrimary}>
          창 닫기
        </button>
      </div>
    </Result>
  );
}

/* ───────────────────────── 함께 읽는 자료 ───────────────────────── */

/**
 * 「( ㄱ )」 같은 빈칸 표지를 칸 모양으로 세운다.
 *
 * 자료와 발문이 같은 표지로 서로를 가리킨다 — 자료의 빈칸이 문제에서 「( ㄱ )에 들어갈
 * 말」로 불린다. 두 곳이 같은 모양이어야 아이가 어느 칸을 묻는지 바로 짚는다.
 */
export function WithBlanks({ text, compact = false }: { text: string; compact?: boolean }) {
  const parts = text.split(/\(\s*([ㄱ-ㅎ])\s*\)/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span
            key={i}
            className={`inline-flex items-center justify-center whitespace-nowrap font-bold text-exam-text ${
              /* 표 칸 안에서는 폭을 늘리지 않는다 — 좁은 칸에서 표가 옆으로 넘친다 */
              compact ? "" : "mx-0.5 min-w-[4.5em] border-b border-exam-text px-2"
            }`}
          >
            ( {part} )
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * 왼쪽에 붙는 자료(보기) 칸.
 *
 * 응시와 해석 두 화면이 같은 것을 그리고, 세트면 문제 여럿이 이 하나를 나눠 읽는다.
 * 시험지처럼 지시문을 위에 두고 본문과 사진을 테두리 상자 안에 담는다 — 문제를
 * 넘겨도 이 상자는 그대로 있다.
 *
 * ── 자료가 없는 독립 문항에서는 그리지 않는다 ──
 * 빈 상자를 왼쪽에 남겨 두지 않는다. 이 칸이 빠진 자리는 문항 칸이 차지한다(ScreenColumn).
 */
export function BriefPanel({
  brief,
  range,
  watermark,
}: {
  brief: Brief;
  range?: string | null;
  /**
   * 「모두의재능2026」 — 넘기면 자료 상자 위에 겹쳐 깐다(ItemWatermark).
   * 응시 화면만 넘긴다. 검수 미리보기처럼 시험지가 아닌 자리에는 깔지 않는다.
   */
  watermark?: string;
}) {
  const zoom = useZoomStyle();
  if (standsAlone(brief)) return null;
  return (
    <section className="font-myeongjo order-2 border-b border-exam-line bg-exam-panel px-6 py-7 lg:order-1 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-10 lg:py-9">
      {/* 글자 크기는 칸 안쪽만 키운다 — 칸의 폭 · 스크롤은 그대로(TextZoom) */}
      <div style={zoom}>
        {/* 시험지처럼 「[1~4] 다음 … 답하시오.」 한 줄로 연다 — 자료 이름표 · 제목 · 안내 문구는
          두지 않는다. 굵은 글씨는 번호에만 둔다(문항 머리와 같은 약속) */}
        <p className="text-[15px] leading-[1.7] text-exam-text">
          {range && <span className="mr-1.5 font-bold tabular-nums">[{range}]</span>}
          {brief.lead ?? "다음을 읽고 물음에 답하시오."}
        </p>

        <div className="relative isolate mt-3 border border-exam-text/70 px-5 py-5 md:px-6">
          <BriefBody brief={brief} />
          {watermark && <ItemWatermark text={watermark} />}
        </div>
      </div>
    </section>
  );
}

/**
 * 세트가 차지하는 문항 번호 — 「1~4」. 문항 하나뿐인 자료면 null(머리에 번호를 달지 않는다).
 */
export function setRange(order: Question[], q: Question) {
  const nums = order.flatMap((x, i) => (x.setId === q.setId ? [i + 1] : []));
  return nums.length > 1 ? `${nums[0]}~${nums[nums.length - 1]}` : null;
}

/** 자료 상자 안 — 왼쪽 자료 · 묶음 머리 자료 · 해석 화면의 접은 자료가 같이 쓴다 */
export function BriefBody({ brief }: { brief: Brief }) {
  return <BlockList blocks={brief.blocks} />;
}

/**
 * 자료 블록을 적힌 차례대로 그린다(lib/content.ts Block).
 *
 * 출제 화면이 쌓은 차례가 곧 시험지의 차례다 — 문단 사이는 좁게, 갈래가 바뀌면 넓게 띄운다.
 * 왼쪽 자료 · 묶음 머리 자료 · 발문 아래 자료가 모두 이것을 쓴다.
 */
export function BlockList({ blocks, className = "" }: { blocks: Block[]; className?: string }) {
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const prev = blocks[i - 1];
        const gap = !prev ? "" : prev.kind === "text" && b.kind === "text" ? "mt-3" : "mt-5";
        return (
          <div key={i} className={gap}>
            <BlockView block={b} />
          </div>
        );
      })}
    </div>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.kind) {
    case "text":
      return (
        <p className="whitespace-pre-line text-[14px] leading-[1.9] text-exam-text">
          <WithBlanks text={b.text} />
        </p>
      );
    case "list":
      return (
        <ul className="space-y-1.5">
          {b.items.map((l, i) => (
            <li
              key={i}
              className={`text-[14px] leading-[1.8] text-exam-text ${
                /* 「[측정 방법]」 같은 소제목은 굵게, 「○ …」 항목은 둘째 줄부터 들여 쓴다 */
                l.startsWith("[") ? "font-bold" : l.startsWith("○") ? "pl-4 -indent-4" : ""
              }`}
            >
              {l}
            </li>
          ))}
        </ul>
      );
    case "images":
      return <FigureRow figures={b.images} sequence={b.layout === "sequence"} />;
    case "table":
      return <ExamTable table={b.table} />;
    case "video":
      return (
        <figure className="mx-auto w-full max-w-[28rem]">
          {/* 대본은 영상 아래 접어 둔다 — 소리를 못 듣는 학생이 같은 내용을 읽을 길 */}
          <video
            src={b.src}
            poster={b.poster}
            controls
            preload="metadata"
            className="w-full rounded-[2px] border border-exam-line bg-black"
          />
          {b.caption && (
            <figcaption className="mt-2 text-center text-[14px] text-exam-text">
              {b.caption}
            </figcaption>
          )}
          {b.transcript && (
            <details className="mt-2 font-sans text-[12px] text-exam-muted">
              <summary className="cursor-pointer">영상 내용 글로 보기</summary>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed">{b.transcript}</p>
            </details>
          )}
        </figure>
      );
    case "audio":
      /* 듣기 문항이라 대본은 학생에게 내보이지 않는다 — 채점 · 검수가 읽는다 */
      return (
        <figure>
          <ListenClip src={b.src} />
          {b.caption && (
            <figcaption className="mt-2 text-[13px] text-exam-text">{b.caption}</figcaption>
          )}
        </figure>
      );
    case "animation":
      return <PendulumClip periodSec={b.periodSec} caption={b.caption} />;
    case "rich":
      return <RichBlock format={b.format} body={b.body} />;
    case "note":
      return <p className="whitespace-pre-line text-[13px] text-exam-text">{b.text}</p>;
    case "box":
      /* 시험지의 〈보기〉 — 이름을 윗선 가운데에 얹는다. 줄바꿈은 그대로 줄을 바꾼다 */
      return (
        <div className="relative mt-2.5 border border-exam-text/70 px-4 pb-3.5 pt-5">
          {b.title && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-exam-panel px-2 text-[13px] font-bold leading-5 text-exam-text">
              〈{b.title}〉
            </span>
          )}
          <p className="whitespace-pre-line text-[14px] leading-[1.8] text-exam-text">
            <WithBlanks text={b.text} />
          </p>
        </div>
      );
  }
}

/** 마크다운 · HTML로 적힌 옛 지문 — 소독(lib/richText.ts)을 거친 뒤 그린다 */
function RichBlock({ format, body }: { format: "markdown" | "html"; body: string }) {
  return (
    <div
      className="text-[14px] leading-[1.9] text-exam-text"
      dangerouslySetInnerHTML={{ __html: renderDetail(format, body, []) }}
    />
  );
}

/* ───────────────────────── 표 ───────────────────────── */

/**
 * 시험지 표 — 칸마다 선을 긋고 가운데 맞춘다.
 *
 * 묶음 머리(groups)가 있으면 두 줄 머리가 된다. 묶음 이름이 빈 자리는 아래 머리 칸을
 * 위로 올려 두 줄을 차지하게 한다(「평균」 · 「주기」처럼 묶이지 않는 칸).
 * 첫 머리가 비어 있으면 첫 열은 줄 이름(「학생 A」)으로 보고 굵게 쓴다.
 */
export function ExamTable({ table }: { table: Table }) {
  const cell = "border border-exam-text/60 px-1.5 py-1.5 2xl:px-2.5";
  const rowLabels = table.head[0] === "";
  /* 묶음 이름이 빈 자리의 열 — 위 줄에서 두 줄짜리로 그리고 아래 줄에서는 건너뛴다 */
  const lifted = new Set<number>();
  if (table.groups) {
    let col = 0;
    for (const g of table.groups) {
      if (!g.label) for (let k = 0; k < g.span; k++) lifted.add(col + k);
      col += g.span;
    }
  }

  return (
    <figure>
      {table.caption && (
        <figcaption className="mb-2 text-[15px] font-bold text-exam-text">
          {table.caption}
        </figcaption>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-center text-[13px] text-exam-text">
          <thead>
            {table.groups && (
              <tr>
                {(() => {
                  let col = 0;
                  return table.groups.flatMap((g) => {
                    const start = col;
                    col += g.span;
                    if (g.label) {
                      return [
                        <th key={`g${start}`} colSpan={g.span} className={`${cell} font-semibold`}>
                          {g.label}
                        </th>,
                      ];
                    }
                    return Array.from({ length: g.span }, (_, k) => (
                      <th key={`h${start + k}`} rowSpan={2} className={`${cell} font-semibold`}>
                        {table.head[start + k]}
                      </th>
                    ));
                  });
                })()}
              </tr>
            )}
            <tr>
              {table.head.map((h, i) =>
                lifted.has(i) ? null : (
                  <th key={i} className={`${cell} font-semibold`}>
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => (
              <tr key={r}>
                {row.map((v, c) => (
                  <td
                    key={c}
                    className={`${cell} tabular-nums ${
                      rowLabels && c === 0
                        ? "whitespace-nowrap font-semibold"
                        : "whitespace-pre-line"
                    }`}
                  >
                    <WithBlanks text={v} compact />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/* ───────────────────────── 사진 ───────────────────────── */

/**
 * 사진 여러 장을 한 줄에 세운다.
 *
 * `sequence`면 시간 순서로 읽는 사진이라 사이에 ⇨를 두고 줄을 바꾸지 않는다 — 세 장이
 * 두 줄로 갈리면 (다)가 (가) 밑으로 내려가 흐름이 끊긴다.
 */
export function FigureRow({
  figures,
  sequence = false,
  className = "",
}: {
  figures: Figure[];
  sequence?: boolean;
  className?: string;
}) {
  if (sequence) {
    return (
      <div className={`flex items-center justify-center gap-1.5 sm:gap-2.5 ${className}`}>
        {figures.map((f, i) => (
          <Fragment key={f.src}>
            {i > 0 && (
              <span aria-hidden className="shrink-0 pb-7 text-[20px] text-exam-text">
                ⇨
              </span>
            )}
            <FigureView figure={f} className="min-w-0 flex-1" />
          </Fragment>
        ))}
      </div>
    );
  }
  return (
    <div className={`flex flex-wrap items-end justify-center gap-4 ${className}`}>
      {figures.map((f) => (
        <FigureView
          key={f.src}
          figure={f}
          className={
            figures.length > 1 ? "w-[calc(50%-0.5rem)] max-w-[16rem]" : "w-full max-w-[13rem]"
          }
        />
      ))}
    </div>
  );
}

/**
 * 사진 한 장.
 *
 * 사진은 자르지 않는다 — 이름표(marks)와 점선 타원(rings)의 좌표가 사진 전체에 대한 %라서,
 * 잘라 내면 표시가 엉뚱한 곳을 가리킨다.
 */
function FigureView({ figure: f, className }: { figure: Figure; className: string }) {
  const arrows = f.marks?.filter((m) => m.toX !== undefined && m.toY !== undefined) ?? [];
  return (
    <figure className={className}>
      <div className="relative">
        {/* 시험지 사진은 원본을 그대로 싣는다 — 크기는 미리 줄여 두었다 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.src} alt={f.alt} className="h-auto w-full" draggable={false} />
        {(arrows.length > 0 || f.rings) && (
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              <marker
                id="fig-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M0 0 L10 5 L0 10 z" fill="#111" />
              </marker>
            </defs>
            {arrows.map((m) => (
              <line
                key={m.label}
                x1={m.x}
                y1={m.y + 4}
                x2={m.toX}
                y2={m.toY}
                stroke="#111"
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
                markerEnd="url(#fig-arrow)"
              />
            ))}
            {f.rings?.map((r) => (
              <ellipse
                key={`${r.x}-${r.y}`}
                cx={r.x}
                cy={r.y}
                rx={r.rx}
                ry={r.ry}
                fill="none"
                stroke="#fff"
                strokeWidth={2}
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        )}
        {f.marks?.map((m) => (
          <span
            key={m.label}
            aria-hidden
            className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-sans text-[12px] font-bold leading-none ${
              /* 화살표 이름표는 검은 글씨, 사진 속에 바로 찍는 이름표는 흰 글씨 */
              m.toX === undefined
                ? "text-white [text-shadow:0_0_3px_#000,0_0_2px_#000]"
                : "text-black [text-shadow:0_0_3px_#fff,0_0_3px_#fff]"
            }`}
            style={{ left: `${m.x}%`, top: `${m.y}%` }}
          >
            {m.label}
          </span>
        ))}
      </div>
      {f.caption && (
        <figcaption className="mt-2 text-center text-[14px] text-exam-text">{f.caption}</figcaption>
      )}
    </figure>
  );
}

/* ───────────────────────── 움직이는 자료 ───────────────────────── */

/**
 * 진자 — 「아래 동영상을 보고 주기를 재시오」의 동영상 자리.
 *
 * 정해진 주기(periodSec)로 한 번 왕복한다. 재생 단추를 눌러야 움직인다 — 아이가 초시계를
 * 먼저 준비하게 하려는 것이다. 주기를 재는 문제라 움직임 줄이기 설정과 상관없이 흔든다.
 */
function PendulumClip({ periodSec, caption }: { periodSec: number; caption: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="mx-auto w-full max-w-[18rem]">
      <div className="relative overflow-hidden rounded-[2px] border border-exam-line bg-[#f4f1ea]">
        <svg viewBox="0 0 200 180" className="block w-full" aria-hidden>
          <rect x="60" y="8" width="80" height="8" rx="2" fill="#b58a57" />
          <g
            style={{
              transformOrigin: "100px 16px",
              animation: playing ? `exam-pendulum ${periodSec}s ease-in-out infinite` : "none",
              transform: playing ? undefined : "rotate(22deg)",
            }}
          >
            <line x1="100" y1="16" x2="100" y2="140" stroke="#6b5a45" strokeWidth="2" />
            <circle cx="100" cy="148" r="14" fill="#b8913f" stroke="#7a5e24" strokeWidth="2" />
          </g>
        </svg>
        {!playing && (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="absolute inset-0 flex items-center justify-center bg-black/10 font-sans"
            aria-label="진자 움직임 재생"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-exam-text text-white">
              <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6" fill="currentColor" aria-hidden>
                <path d="M7 4.5v15l12-7.5z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 flex items-center justify-between gap-2 font-sans text-[12px] text-exam-muted">
        <span>{caption}</span>
        {playing && (
          <button
            type="button"
            onClick={() => setPlaying(false)}
            className="rounded-[2px] border border-exam-line px-2 py-0.5 text-exam-text hover:bg-exam-raised"
          >
            멈추기
          </button>
        )}
      </figcaption>
    </figure>
  );
}

/* ───────────────────────── 오른쪽 문제 칸 ───────────────────────── */

/** 「문항 3」 또는 묶음이면 「문항 2~3」 */
export function numbersText(order: Question[], screen: Question[]) {
  const first = order.indexOf(screen[0]) + 1;
  const last = order.indexOf(screen[screen.length - 1]) + 1;
  return first === last ? `문항 ${first}` : `문항 ${first}~${last}`;
}

/**
 * 가운데 칸 — 세트 차례 줄 아래에 이 화면의 문제(보통 하나, 묶음이면 여럿)를 세운다.
 * 묶음 머리 자료(groupBrief)가 있으면 문제들 위에 먼저 둔다.
 * 응시와 셋트가 같은 틀을 쓰고, 문제를 어떻게 그릴지는 부르는 쪽이 정한다.
 *
 * ── 독립 문항은 가운데 한 칸 ──
 * 함께 읽는 자료가 없으면 왼쪽 자료 칸이 없다(BriefPanel). 이 칸이 그 자리까지 차지하고
 * (자료 · 문제 두 칸), 문항은 그 가운데에 읽기 좋은 폭으로 둔다 — 두 칸 폭에 그대로 펴면
 * 발문 한 줄이 화면 끝에서 끝까지 늘어진다.
 */
export function ScreenColumn({
  order,
  screen,
  renderQuestion,
  watermark,
}: {
  order: Question[];
  screen: Question[];
  renderQuestion: (q: Question) => ReactNode;
  /** 「모두의재능2026」 — 넘기면 묶음 머리 자료 위에 겹쳐 깐다. 문항의 것은 QuestionBody가 따로 받는다 */
  watermark?: string;
}) {
  const groupBrief = screen[0].groupBrief;
  const alone = standsAlone(screen[0].brief);
  const zoom = useZoomStyle();
  return (
    /* key — 화면이 바뀌면 칸을 새로 세워 스크롤이 맨 위에서 시작한다 */
    <div
      key={screen[0].id}
      className={`order-3 lg:order-2 lg:overflow-y-auto ${alone ? "lg:col-span-2" : ""}`}
    >
      <div className={alone ? "mx-auto w-full max-w-[56rem]" : undefined} style={zoom}>
        {groupBrief && (
          <section className="font-myeongjo border-b border-exam-line px-6 pt-7 pb-6 lg:px-10">
            {/* 묶음 머리도 굵은 글씨는 번호에만 — 「[1~4] 다음을 읽고 물음에 답하시오.」 */}
            <p className="text-[15px] leading-[1.7] text-exam-text">
              <span className="mr-1.5 font-bold tabular-nums">
                {numbersText(order, screen).replace("문항 ", "[")}]
              </span>
              {groupBrief.lead ?? "다음을 읽고 물음에 답하시오."}
            </p>
            <div className="relative isolate mt-4 border border-exam-text/70 px-3 py-4 xl:px-5 xl:py-5">
              <BriefBody brief={groupBrief} />
              {watermark && <ItemWatermark text={watermark} />}
            </div>
          </section>
        )}
        <div className="divide-y divide-exam-line">{screen.map(renderQuestion)}</div>
      </div>
    </div>
  );
}

/* ───────────────────────── 문항 한 덩이 ───────────────────────── */

/**
 * 발문 · 보기 · 답 쓰는 칸.
 *
 * 답 쓰는 칸은 다섯 중 하나다 — 객관식 보기, 선 잇기(./MatchAnswer.tsx), 괄호 칸(시험지의
 * 「○ 차이점 : (    )」), 긴 글 칸, 사진을 올리는 칸. 글로 쓰는 칸(짧은 칸 · 쓰는 칸 · 긴 글
 * 칸)에는 음성 입력이 붙는다 — 말한 것을 글로 받아 적어 그 칸에 잇는다.
 */
export function QuestionBody(props: Parameters<typeof QuestionBodyInner>[0]) {
  /* 문항 출제에서 음성 입력을 끈 문항은 글 칸에 「음성 입력」 단추를 세우지 않는다 */
  return (
    <DictateOn value={props.q.dictate ?? true}>
      <QuestionBodyInner {...props} />
    </DictateOn>
  );
}

function QuestionBodyInner({
  q,
  num,
  value,
  onAnswer,
  watermark,
  graded,
  matchPick,
  marked = false,
  onMark,
}: {
  q: Question;
  /** 학생에게 보이는 문제 번호 — 푸는 차례로 매긴다 */
  num: number;
  value: number | string | undefined;
  /** 답을 어디에 적을지는 부르는 쪽이 정한다 — 응시는 응시 기록에, 셋트는 셋트 저장소에 */
  onAnswer: (value: number | string) => void;
  /** 「모두의재능2026」 — 넘기면 이 문항 위에 겹쳐 깐다(ItemWatermark). 응시 화면만 넘긴다 */
  watermark?: string;
  /**
   * 채점한 모양으로 세운다 — 정답과 해설의 「답안 풀이 보기」 창이 넘긴다
   * (components/exam/AnswerReview.tsx).
   *
   * 문항은 응시 때 모양 그대로 두고 셋만 달라진다. 번호 위에 정오 딱지(정답 · 오답 · 미응답 ·
   * 채점 중)가 붙고, 객관식은 정답 보기를 짚고, 답을 고치는 손잡이(음성 입력 · 사진 바꾸기)는
   * 걷는다. 긴 글은 칸 안에서 스크롤하지 않고 쓴 만큼 모두 편다. 선 잇기는 낸 선을 정답과
   * 견주어 색으로 가르고 잇지 않은 정답을 점선으로 더한다.
   */
  graded?: Mark;
  /**
   * 선 잇기에서 고른 항목 — 디자인 보기가 「항목을 고른 상태」를 주소로 굳힐 때만 넘긴다
   * (null이면 아무것도 고르지 않은 채). 응시 화면은 넘기지 않는다.
   */
  matchPick?: MatchPick | null;
  /** 학생이 체크해 둔 문항인가 */
  marked?: boolean;
  /** 넘기면 문항 번호 위에 체크 단추(MarkToggle)를 둔다 — 응시 화면만 넘긴다 */
  onMark?: () => void;
}) {
  const review = graded !== undefined;
  const mark = onMark && !review ? <MarkToggle on={marked} onToggle={onMark} /> : null;
  /* 답 칸 표지로 쓴 문항 — 칸이 발문의 그 자리에 선다(SlotStem). 보기 고르기는 표지를 쓰지 않는다 */
  if (q.type !== "choice" && hasSlots(q.stem)) {
    return (
      <section className="font-myeongjo relative isolate px-6 py-7 lg:px-10 lg:py-9">
        {graded && <GradeTag mark={graded} />}
        {mark}
        <SlotStem
          q={q}
          num={num}
          value={value}
          onAnswer={onAnswer}
          readOnly={review}
          matchPick={matchPick}
        />
        {watermark && <ItemWatermark text={watermark} />}
      </section>
    );
  }
  return (
    <section className="font-myeongjo relative isolate px-6 py-7 lg:px-10 lg:py-9">
      {graded && <GradeTag mark={graded} />}
      {mark}
      {/*
        시험지처럼 **번호를 발문 왼쪽에** 붙인다.
        굵은 글씨는 번호에만 둔다 — 발문까지 굵으면 한 덩이가 통째로 강조되어, 무엇이 문항을
        가르는 표시인지 안 보인다. 유형(객관식 · 서술형)은 적지 않는다. 보기가 있으면 고르는
        문제이고 없으면 쓰는 문제라, 화면이 이미 말하고 있는 것을 글로 한 번 더 적는 셈이다.
      */}
      <h1 className="flex gap-2.5 text-[15px] leading-[1.7] text-exam-text">
        <span className="shrink-0 font-bold tabular-nums">{num}.</span>
        <span className="whitespace-pre-line">
          <WithBlanks text={q.stem} />
        </span>
      </h1>

      {q.blocks && q.blocks.length > 0 && <BlockList blocks={q.blocks} className="mt-6" />}

      {q.type === "choice" ? (
        <ChoiceList
          name={q.id}
          choices={q.choices ?? []}
          value={typeof value === "number" ? value : undefined}
          onPick={onAnswer}
          answer={review ? q.answer : undefined}
        />
      ) : q.match ? (
        <MatchAnswer
          match={q.match}
          value={value}
          onAnswer={onAnswer}
          readOnly={review}
          answer={review ? q.match.pairs : undefined}
          pick={matchPick}
        />
      ) : q.upload === "image" ? (
        <ImageAnswer value={value} onAnswer={onAnswer} readOnly={review} />
      ) : q.blanks ? (
        <BlankFields
          q={q}
          blanks={q.blanks}
          value={value}
          onAnswer={onAnswer}
          readOnly={review}
        />
      ) : (
        <div className="mt-7">
          {q.guide && (
            <ol className={`mb-4 space-y-2 p-5 ${panel}`}>
              <li className={eyebrow}>이렇게 써 보세요</li>
              {q.guide.map((g, i) => (
                <li key={g} className="flex gap-2.5 text-[14px] leading-relaxed text-exam-text">
                  <span className="font-bold tabular-nums text-exam-muted">{i + 1}.</span>
                  {g}
                </li>
              ))}
            </ol>
          )}
          {review ? (
            <>
              {/* 낸 글 — 칸 높이를 정하지 않는다. 긴 글도 칸 안에서 스크롤하지 않고 쓴 만큼
                  모두 보인다 */}
              <p className="relative z-20 min-h-[6.5rem] whitespace-pre-wrap rounded-[2px] border border-exam-line bg-exam-panel px-4 py-3.5 text-[14px] leading-[1.9] text-exam-text [overflow-wrap:anywhere]">
                {typeof value === "string" && value.trim() ? (
                  value
                ) : (
                  <span className="font-sans text-[13px] text-exam-muted">쓰지 않았습니다.</span>
                )}
              </p>
              <p className="relative z-20 mt-2 text-right font-sans text-[12px] tabular-nums text-exam-muted">
                {(typeof value === "string" ? value : "").trim().length}자
              </p>
            </>
          ) : (
            <>
              {/* relative z-20 — 문항 위에 얹은 워터마크보다 위에 선다. 여기는 찍혀 나갈 문항이
                  아니라 아이가 쓰는 자리라, 쓴 글 위로 무늬가 지나가지 않게 한다 */}
              <textarea
                rows={9}
                value={typeof value === "string" ? value : ""}
                onChange={(e) => onAnswer(e.target.value)}
                placeholder={q.placeholder}
                aria-label="서술형 답안"
                className="relative z-20 w-full rounded-[2px] border border-exam-line bg-exam-panel px-4 py-3.5 text-[14px] leading-[1.9] text-exam-text outline-none transition-colors placeholder:text-exam-muted/60 focus:border-exam-text"
              />
              <DictateBar
                onText={(t) => onAnswer(addSpoken(typeof value === "string" ? value : "", t))}
              >
                {(typeof value === "string" ? value : "").trim().length}자
              </DictateBar>
            </>
          )}
        </div>
      )}

      {watermark && <ItemWatermark text={watermark} />}
    </section>
  );
}

/* ───────────────────────── 답 칸 표지 ───────────────────────── */

/** 칸 너비 — 쓴 만큼 늘어난다. 한글은 한 글자가 1em, 숫자 · 영문은 그 반쯤이다 */
const slotWidth = (v: string) => {
  const len = [...v].reduce((n, c) => n + (/[ㄱ-힝]/.test(c) ? 1 : 0.6), 0);
  return `${Math.min(Math.max(4.5, len + 1.6), 22)}em`;
};

/**
 * 답 칸 표지로 쓴 문항 — 발문의 표지 자리에 칸을 세운다(lib/answerSlots.ts).
 *
 * 「강물은 ( [정답1] )보다 …」의 자리에는 문장 안의 짧은 칸이, 「이유를 쓰시오. {서술형1}」의
 * 자리에는 쓰는 칸이 선다. 이름 붙은 칸을 발문 아래에 늘어놓는 괄호 칸(BlankFields)과 달리 칸이
 * 글 안에 있어, 아이가 어느 괄호에 무엇을 쓰는지 다시 맞춰 보지 않는다.
 *
 *   문장 안     정답 — 짧은 칸 · OX — O · X 단추 · 선택 — 고르는 단추
 *   따로 서는   서술형 — 몇 줄 쓰는 칸 · 논술형 — 긴 글 칸 · 그리기 · 사진 · 선 잇기
 *
 * 답은 괄호 칸과 같은 꼴로 담는다 — 칸 차례대로(joinBlanks). 사진 · 선 잇기는 문항 하나에 하나뿐이라
 * 그 칸의 답을 그대로 담는다. 채점 · 정오표 · 답안 풀이가 그대로 읽는다.
 *
 * ── 문장 안 칸의 음성 입력 ──
 * 칸마다 단추를 세우면 한 문장에 「음성 입력」이 둘셋 끼어 문장이 읽히지 않는다. 단추는 하나만,
 * 마지막으로 누른 빈칸(없으면 첫 빈칸) 바로 옆에 붙인다 — 다른 빈칸을 누르면 그 옆으로 옮겨 간다.
 * 발문 아래에 한 줄로 따로 두었을 때는 쓰는 칸의 음성 입력 줄과 나란히 서서 어느 칸 것인지 헷갈렸다.
 */
function SlotStem({
  q,
  num,
  value,
  onAnswer,
  readOnly,
  matchPick,
}: {
  q: Question;
  num: number;
  value: number | string | undefined;
  onAnswer: (value: number | string) => void;
  readOnly: boolean;
  matchPick?: MatchPick | null;
}) {
  const flows = slotFlows(q.stem);
  const blanks = q.blanks ?? [];
  const values = splitBlanks(value, blanks.length);
  const put = (i: number, v: string) => {
    const next = values.slice();
    next[i] = v;
    onAnswer(joinBlanks(next));
  };
  const indexOf = (m: SlotMark) => blanks.findIndex((b) => b.slot === m.key);
  const placed = new Set(
    flows.flatMap((f) =>
      "block" in f ? [indexOf(f.block)] : f.line.flatMap((r) => ("mark" in r ? [indexOf(r.mark)] : [])),
    ),
  );
  /* 발문에 자리가 없는 칸 — 표지를 지운 뒤 칸만 남은 옛 문항. 예전처럼 발문 아래에 늘어놓는다 */
  const loose = blanks.map((_, i) => i).filter((i) => !placed.has(i));

  /* 음성 입력이 받아 적을 문장 안 짧은 칸 */
  const shorts = blanks.flatMap((b, i) => (placed.has(i) && slotKindOf(b.slot) === "short" ? [i] : []));
  const [target, setTarget] = useState<number | null>(null);
  const aim = target ?? shorts.find((i) => !values[i].trim()) ?? shorts[0] ?? null;

  const inline = (m: SlotMark, key: number) => {
    const i = indexOf(m);
    if (i < 0) return null;
    const b = blanks[i];
    const v = values[i];
    if (m.kind === "short") {
      return (
        <span key={key} className="relative z-20 mx-0.5 inline-flex items-baseline gap-1">
          {readOnly ? (
            <span
              className="inline-block min-w-[4.5em] border-b border-exam-text px-2 text-center font-bold"
              style={{ minWidth: slotWidth(v) }}
            >
              {v.trim() || " "}
            </span>
          ) : (
            <input
              value={v}
              onChange={(e) => put(i, e.target.value)}
              onFocus={() => setTarget(i)}
              placeholder={b.placeholder}
              aria-label={`${num}번 ${i + 1}번째 빈칸`}
              style={{ width: slotWidth(v || b.placeholder || "") }}
              className="h-9 max-w-full border-b border-exam-text/50 bg-transparent px-1.5 text-center text-[15px] font-bold text-exam-text outline-none transition-colors placeholder:font-normal placeholder:text-exam-muted/50 focus:border-exam-text"
            />
          )}
          {b.suffix && <span>{b.suffix}</span>}
          {!readOnly && aim === i && (
            <DictateButton
              compact
              label={`${i + 1}번째 빈칸`}
              onText={(t) => {
                put(i, t.trim());
                /* 받아 적은 빈칸에 단추를 붙들어 둔다 — 그대로 두면 다음 빈칸으로 옮겨 가 듣던 것이 끊긴다 */
                setTarget(i);
              }}
            />
          )}
        </span>
      );
    }
    const options = (m.kind === "ox" ? ["O", "X"] : (b.options ?? [])).filter((o) => o.trim());
    return (
      <span
        key={key}
        role="radiogroup"
        aria-label={`${num}번 ${i + 1}번째 ${m.kind === "ox" ? "O · X" : "고르는 칸"}`}
        className="relative z-20 mx-0.5 inline-flex flex-wrap items-center gap-1.5 align-middle"
      >
        {options.map((o) => {
          const on = v === o;
          return (
            <label
              key={o}
              className={`relative inline-flex items-center justify-center border text-[14px] transition-colors ${
                m.kind === "ox" ? "h-8 w-8 rounded-full font-bold" : "rounded-[2px] px-3 py-1"
              } ${
                on
                  ? "border-exam-text bg-exam-text font-bold text-white"
                  : `border-exam-line text-exam-text ${readOnly ? "" : "hover:border-exam-muted"}`
              } ${readOnly ? "cursor-default" : "cursor-pointer"} has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-exam-text`}
            >
              <input
                type="radio"
                name={`${q.id}-slot-${i}`}
                checked={on}
                disabled={readOnly}
                /* 같은 것을 다시 누르면 지운다 — 잘못 고른 것을 되돌릴 길 */
                onClick={() => put(i, on ? "" : o)}
                onChange={() => {}}
                className="sr-only"
              />
              {o}
            </label>
          );
        })}
      </span>
    );
  };

  const line = (runs: SlotRun[]) =>
    runs.map((r, k) =>
      "mark" in r ? inline(r.mark, k) : "text" in r ? <WithBlanks key={k} text={r.text} /> : null,
    );

  const block = (m: SlotMark) => {
    if (m.kind === "photo") {
      return q.upload ? <ImageAnswer value={value} onAnswer={onAnswer} readOnly={readOnly} /> : null;
    }
    if (m.kind === "match") {
      return q.match ? (
        <MatchAnswer
          match={q.match}
          value={value}
          onAnswer={onAnswer}
          readOnly={readOnly}
          answer={readOnly ? q.match.pairs : undefined}
          pick={matchPick}
        />
      ) : null;
    }
    const i = indexOf(m);
    if (i < 0) return null;
    const b = blanks[i];
    const v = values[i];
    if (m.kind === "draw") {
      return (
        <div className="mt-5">
          <DrawPad
            background={b.draw ?? ""}
            value={v}
            onChange={(x) => put(i, x)}
            label={`${i + 1}번째`}
            readOnly={readOnly}
            inset={false}
          />
        </div>
      );
    }
    const long = m.kind === "essay";
    return (
      <div className="mt-5">
        {readOnly ? (
          <p
            className={`relative z-20 whitespace-pre-wrap rounded-[2px] border border-exam-line bg-exam-panel px-4 py-3.5 text-[14px] leading-[1.9] text-exam-text [overflow-wrap:anywhere] ${
              long ? "min-h-[6.5rem]" : "min-h-[4.5rem]"
            }`}
          >
            {v.trim() ? (
              v
            ) : (
              <span className="font-sans text-[13px] text-exam-muted">쓰지 않았습니다.</span>
            )}
          </p>
        ) : (
          <>
            <textarea
              rows={long ? 9 : 4}
              value={v}
              onChange={(e) => put(i, e.target.value)}
              placeholder={b.placeholder ?? "여기에 쓰세요"}
              aria-label={`${num}번 ${i + 1}번째 ${long ? "논술형" : "서술형"} 답 칸`}
              className="relative z-20 w-full rounded-[2px] border border-exam-line bg-exam-panel px-4 py-3.5 text-[14px] leading-[1.9] text-exam-text outline-none transition-colors placeholder:text-exam-muted/60 focus:border-exam-text"
            />
            <DictateBar onText={(t) => put(i, addSpoken(v, t))}>{v.trim().length}자</DictateBar>
          </>
        )}
      </div>
    );
  };

  const [head, ...rest] = flows;
  const opening = head && "line" in head ? head.line : [];
  const after = head && "block" in head ? flows : rest;

  /* 두 칸 격자 — 번호 | 글. 발문 뒤에 이어지는 글줄(「(2) …」 · 「○ 이유 :」)도 둘째 칸에 서서 발문
     글과 같은 자리에서 시작하고, 칸(쓰는 칸 · 그림 칸 · 자료)은 두 칸을 다 쓴다 — 다른 문항의 답 칸과
     같은 폭이다 */
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 text-[15px] leading-[1.7] text-exam-text">
      <span aria-hidden className="font-bold tabular-nums">
        {num}.
      </span>
      <h1 className="min-w-0 whitespace-pre-line">
        <span className="sr-only">{num}. </span>
        {line(opening)}
      </h1>

      {q.blocks && q.blocks.length > 0 && (
        <div className="col-span-2">
          <BlockList blocks={q.blocks} className="mt-6" />
        </div>
      )}

      {after.map((f, k) => (
        <Fragment key={k}>
          {"block" in f ? (
            <div className="col-span-2 min-w-0">{block(f.block)}</div>
          ) : (
            <p className="col-start-2 mt-5 min-w-0 whitespace-pre-line">{line(f.line)}</p>
          )}
        </Fragment>
      ))}

      {loose.length > 0 && (
        <div className="col-span-2">
          <BlankFields q={q} blanks={blanks} value={value} onAnswer={onAnswer} readOnly={readOnly} only={loose} />
        </div>
      )}
    </div>
  );
}

/**
 * 객관식 보기 — 번호 동그라미를 칠해 고른다.
 *
 * 문항의 보기와 셋트 앞의 「흥미 있는 과목」(components/exam/TrialSession.tsx)이 같은 것을
 * 쓴다. 가입 전에 처음 고르는 보기와 그 뒤에 받는 문항의 보기가 같은 손짓이어야 한다.
 */
export function ChoiceList({
  name,
  choices,
  value,
  onPick,
  legend = "보기 선택",
  answer,
}: {
  /** 라디오 묶음의 이름 — 한 화면에 문항이 여럿 서므로 문항마다 달라야 한다 */
  name: string;
  choices: string[];
  /** 고른 보기의 차례(0부터) — 아직 고르지 않았으면 없다 */
  value: number | undefined;
  onPick: (index: number) => void;
  /** 낭독기에 읽히는 묶음 이름 */
  legend?: string;
  /**
   * 정답 보기의 차례(0부터) — 넘기면 **채점한 모양**으로 선다(답안 풀이).
   *
   * 보기의 자리와 글은 응시 때 그대로다. 정답 보기의 번호를 초록으로, 틀리게 고른 보기의
   * 번호를 붉게 칠하고 줄 끝에 「정답」 · 「내 답」을 적는다 — 색을 못 보는 아이도 글로 읽는다.
   * 이미 낸 답이라 보기는 눌리지 않는다.
   */
  answer?: number;
}) {
  const graded = answer !== undefined;
  return (
    <fieldset className="relative mt-6">
      <legend className="sr-only">{legend}</legend>
      {/* 보기마다 상자를 두르지 않는다 — 큐넷 CBT·맞춤형 학업성취도 자율평가·ETS가
            모두 번호 표시만 칠한다. 종이 시험지에서 번호에 동그라미를 치던 손짓 그대로다.
            상자를 걷으면 화면이 조용해지고, 고른 답 하나만 검게 남는다.
            -mx-3: 누르는 자리는 좌우로 넓히되 글줄은 발문과 같은 선에서 시작한다. */}
      <ul className="-mx-3">
        {choices.map((c, i) => {
          const on = value === i;
          /* 채점한 모양 — 정답 보기와, 틀리게 고른 보기 */
          const key = graded && i === answer;
          const miss = graded && on && !key;
          return (
            <li key={c}>
              {/* relative는 숨긴 라디오(sr-only)를 이 칸에 붙잡아 둔다 — 없으면 문서 맨
                    위를 기준으로 놓여 응시 화면 바깥에 스크롤이 생긴다. */}
              <label
                className={`group relative flex items-start gap-3.5 rounded-[2px] px-3 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-exam-text ${
                  graded ? "cursor-default" : "cursor-pointer hover:bg-exam-raised"
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={i}
                  checked={on}
                  disabled={graded}
                  onChange={() => onPick(i)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={`mt-px flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border text-[11.5px] font-bold tabular-nums transition-colors ${
                    miss
                      ? "border-rose-600 bg-rose-600 text-white"
                      : key
                        ? on
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-emerald-600 text-emerald-700"
                        : on
                          ? "border-exam-text bg-exam-text text-white"
                          : `border-exam-line text-exam-muted ${
                              graded ? "" : "group-hover:border-exam-muted"
                            }`
                  }`}
                >
                  {i + 1}
                </span>
                <span
                  className={`text-[14px] leading-[1.7] ${
                    on || key ? "font-semibold text-exam-text" : "text-exam-text"
                  }`}
                >
                  {c}
                </span>
                {(key || miss) && (
                  <span
                    className={`ml-auto shrink-0 self-center whitespace-nowrap pl-2 font-sans text-[12px] font-bold ${
                      key ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {key ? (on ? "내 답 · 정답" : "정답") : "내 답"}
                  </span>
                )}
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** 채점한 문항 머리에 붙는 정오 딱지의 색 */
const gradeTone: Record<Mark, string> = {
  right: "border-emerald-600 bg-emerald-600 text-white",
  partial: "border-amber-500 bg-amber-500 text-white",
  wrong: "border-rose-600 bg-rose-600 text-white",
  empty: "border-rose-300 bg-rose-50 text-rose-700",
  pending: "border-exam-line bg-exam-raised text-exam-muted",
};

/**
 * 정오 딱지 — 번호 위에 한 줄. 고딕으로 적는다: 시험지의 글이 아니라 화면이 하는 말이다
 * (서술형 글자 수 표시와 같은 규칙).
 */
function GradeTag({ mark }: { mark: Mark }) {
  return (
    <p className="relative z-20 mb-3 font-sans">
      <span
        className={`inline-flex h-6 items-center rounded-[2px] border px-2 text-[12px] font-bold ${gradeTone[mark]}`}
      >
        {markLabel[mark]}
      </span>
    </p>
  );
}

/** 문제 머리의 유형 이름 */
function kindLabel(q: Question) {
  if (q.type === "choice") return "객관식";
  if (q.match) return "선 잇기";
  if (q.blanks?.every((b) => b.options)) return "연결형";
  return "서술형";
}

/**
 * 괄호 칸 — 시험지의 「○ 차이점 : (        )」.
 *
 * 칸 이름을 앞에 세우고 괄호 안에 답하게 한다. 칸은 다섯 가지다 —
 *   고르는 칸  보기(options)를 단추로 늘어놓고 하나를 고른다. 고른 것이 괄호 안에 들어간다
 *   문장 칸    「강물은 ( )보다 ( )에서 …」처럼 문장 속 괄호마다 짧게 쓴다(template)
 *   짧은 칸    값 하나(방위각)와 단위(°)
 *   그림 칸    밑그림 위에 그린다(draw)
 *   쓰는 칸    답이 길어지면 따라 늘어난다. 줄바꿈은 받지 않는다(한 칸에 한 답)
 */
function BlankFields({
  q,
  blanks,
  value,
  onAnswer,
  readOnly = false,
  only,
}: {
  q: Question;
  blanks: Blank[];
  value: number | string | undefined;
  onAnswer: (value: string) => void;
  /**
   * 낸 답을 보기만 한다(답안 풀이) — 음성 입력 단추와 「여기에 쓰세요」 같은 안내 글을 걷고,
   * 쓰는 칸은 글이 길어도 모두 보이도록 칸 대신 글로 세운다.
   */
  readOnly?: boolean;
  /**
   * 이 차례의 칸만 세운다 — 답 칸 표지로 쓴 문항에서 발문에 자리가 없는 칸(SlotStem).
   * 답은 칸 전체의 차례로 담으므로 칸을 걸러 넘기지 않고 차례만 넘긴다.
   */
  only?: number[];
}) {
  const values = splitBlanks(value, blanks.length);
  const put = (i: number, v: string) => {
    const next = values.slice();
    next[i] = v;
    onAnswer(joinBlanks(next));
  };
  return (
    <ul className="mt-7 space-y-5">
      {blanks.map((b, i) => {
        if (only && !only.includes(i)) return null;
        const id = `${q.id}-blank-${i}`;
        const label = (sep: string) => (
          <>
            <span aria-hidden className="text-[13px]">
              ○
            </span>
            {b.label && (
              <>
                <WithBlanks text={b.label} />
                <span aria-hidden>{sep}</span>
              </>
            )}
          </>
        );

        if (b.options) {
          return (
            <li key={i}>
              <fieldset className="relative">
                <legend className="flex items-center gap-2 text-[14px] font-bold text-exam-text">
                  {label("-")}
                  <span className="inline-flex min-w-[8em] items-center gap-1.5 text-[14px] font-bold">
                    <span aria-hidden>(</span>
                    <span className={values[i] ? "" : "font-normal text-exam-muted/60"}>
                      {values[i]
                        ? (values[i].match(/^\(\S\)/)?.[0] ?? values[i])
                        : readOnly
                          ? ""
                          : "고르세요"}
                    </span>
                    <span aria-hidden>)</span>
                  </span>
                </legend>
                <div className="mt-2.5 flex flex-wrap gap-2 pl-6">
                  {b.options.map((o) => {
                    const on = values[i] === o;
                    return (
                      <label
                        key={o}
                        className={`relative rounded-[2px] border px-3.5 py-2 text-[14px] transition-colors ${
                          readOnly ? "cursor-default" : "cursor-pointer"
                        } ${
                          on
                            ? "border-exam-text font-bold text-exam-text shadow-[inset_0_0_0_1px_var(--color-exam-text)]"
                            : `border-exam-line text-exam-text ${
                                readOnly ? "" : "hover:border-exam-muted"
                              }`
                        }`}
                      >
                        <input
                          type="radio"
                          name={id}
                          checked={on}
                          disabled={readOnly}
                          /* 같은 것을 다시 누르면 지운다 — 잘못 고른 것을 되돌릴 길 */
                          onClick={() => put(i, on ? "" : o)}
                          onChange={() => {}}
                          className="sr-only"
                        />
                        {o}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          );
        }

        if (b.template) {
          const slots = slotValues(b.template, values[i]);
          const pieces = b.template.split("{}");
          return (
            <li key={i}>
              <div
                role="group"
                aria-label={b.label || "문장 속 빈칸"}
                className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[14px] font-bold text-exam-text"
              >
                {label(":")}
                {pieces.map((piece, k) => (
                  <Fragment key={k}>
                    {piece && <span className="font-normal">{piece}</span>}
                    {k < pieces.length - 1 && (
                      <span className="inline-flex items-center gap-1 font-normal">
                        <span aria-hidden>(</span>
                        <input
                          aria-label={`${k + 1}번째 괄호`}
                          value={slots[k]}
                          readOnly={readOnly}
                          onChange={(e) => {
                            const next = slots.slice();
                            next[k] = e.target.value.replaceAll(SLOT, "");
                            put(i, next.join(SLOT));
                          }}
                          className="h-10 w-20 border-b border-exam-line bg-transparent px-1 text-center text-[14px] font-bold text-exam-text outline-none transition-colors focus:border-exam-text"
                        />
                        <span aria-hidden>)</span>
                      </span>
                    )}
                  </Fragment>
                ))}
              </div>
            </li>
          );
        }

        if (b.draw !== undefined) {
          return (
            <li key={i}>
              <p className="flex items-center gap-2 text-[14px] font-bold text-exam-text">
                {label("")}
              </p>
              <DrawPad
                background={b.draw}
                value={values[i]}
                onChange={(v) => put(i, v)}
                label={b.label}
                readOnly={readOnly}
              />
            </li>
          );
        }

        return (
          /* flex-wrap — 칸이 좁으면 음성 입력 단추가 아랫줄로 내려간다. 단추에 밀려 쓰는
             칸이 몇 글자 폭으로 줄어들면 답을 쓸 수 없다 */
          <li key={i} className="flex flex-wrap items-start gap-x-3 gap-y-2">
            <label
              htmlFor={id}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap pt-2.5 text-[14px] font-bold text-exam-text"
            >
              {label(":")}
            </label>
            <div
              className={`flex min-w-0 items-start gap-1.5 text-[14px] text-exam-text ${
                b.short ? "" : "min-w-[11rem] flex-1"
              }`}
            >
              <span aria-hidden className="pt-2">
                (
              </span>
              {readOnly ? (
                /* 낸 답 — 칸이 아니라 글이다. 길어도 줄이 바뀌며 모두 보인다 */
                <p
                  id={id}
                  className={
                    b.short
                      ? "flex h-11 w-24 items-center justify-center border-b border-exam-line px-2 text-[14px] tabular-nums text-exam-text"
                      : "min-h-11 w-full whitespace-pre-wrap border-b border-exam-line px-2 py-2 text-[14px] leading-[1.7] text-exam-text [overflow-wrap:anywhere]"
                  }
                >
                  {values[i]}
                </p>
              ) : b.short ? (
                <input
                  id={id}
                  value={values[i]}
                  onChange={(e) => put(i, e.target.value)}
                  placeholder={b.placeholder}
                  className="h-11 w-24 border-b border-exam-line bg-transparent px-2 text-center text-[14px] tabular-nums text-exam-text outline-none transition-colors placeholder:text-exam-muted/50 focus:border-exam-text"
                />
              ) : (
                <textarea
                  id={id}
                  rows={1}
                  value={values[i]}
                  onChange={(e) => put(i, e.target.value.replace(/\n/g, " "))}
                  placeholder={b.placeholder ?? "여기에 쓰세요"}
                  className="field-sizing-content min-h-11 w-full resize-none border-b border-exam-line bg-transparent px-2 py-2 text-[14px] leading-[1.7] text-exam-text outline-none transition-colors placeholder:text-exam-muted/50 focus:border-exam-text"
                />
              )}
              {b.suffix && <span className="pt-2 text-[14px]">{b.suffix}</span>}
              <span aria-hidden className="pt-2">
                )
              </span>
            </div>
            {!readOnly && (
              <DictateButton
                label={b.label}
                onText={(t) => put(i, b.short ? t : addSpoken(values[i], t))}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * 그림 칸 — 밑그림 위에 손으로 그린다.
 *
 * 밑그림은 캔버스 뒤 배경으로만 깔고 캔버스에는 그은 선만 담는다. 그래서 저장되는 그림이
 * 가볍고(투명 PNG), 다시 열면 같은 밑그림 위에 그 선이 돌아온다. 마우스 · 펜 · 손가락을
 * 모두 받는다.
 */
function DrawPad({
  background,
  value,
  onChange,
  label,
  readOnly = false,
  inset = true,
}: {
  background: string;
  value: string;
  onChange: (v: string) => void;
  label: string;
  /** 그린 것을 보기만 한다(답안 풀이) — 펜 · 지우개를 걷고 그림만 세운다 */
  readOnly?: boolean;
  /** 칸 이름 아래로 들여 세우는가 — 발문의 표지 자리에 서는 그림 칸(SlotStem)은 들이지 않는다 */
  inset?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [eraser, setEraser] = useState(false);
  const SIZE = 640;

  /* 저장된 그림을 한 번 되살린다 — 이후에는 캔버스가 원본이다 */
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !value) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, SIZE, SIZE);
    img.src = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 열 때만 되살린다
  }, []);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE];
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext("2d")!;
    /* 캔버스 밖으로 나가도 선이 이어지게 붙잡는다 — 붙잡지 못해도 그리기는 된다 */
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    drawing.current = true;
    const [x, y] = point(e);
    ctx.globalCompositeOperation = eraser ? "destination-out" : "source-over";
    ctx.strokeStyle = "#1d4ed8";
    ctx.lineWidth = eraser ? 28 : 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const [x, y] = point(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  const end = () => {
    if (!drawing.current || !canvas.current) return;
    drawing.current = false;
    onChange(canvas.current.toDataURL("image/png"));
  };
  const clear = () => {
    const c = canvas.current;
    if (!c) return;
    c.getContext("2d")!.clearRect(0, 0, SIZE, SIZE);
    onChange("");
  };

  if (readOnly) {
    return (
      <div className={inset ? "mt-2.5 pl-6" : "mt-2.5"}>
        <div
          className="relative aspect-square w-full max-w-[20rem] overflow-hidden rounded-[2px] border border-exam-text/60 bg-white bg-cover bg-center"
          style={background ? { backgroundImage: `url(${background})` } : undefined}
        >
          {value && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={value}
              alt={`${label} 칸에 그린 그림`}
              draggable={false}
              className="absolute inset-0 h-full w-full"
            />
          )}
        </div>
        {!value && (
          <p className="mt-2 font-sans text-[12px] text-exam-muted">그리지 않았습니다.</p>
        )}
      </div>
    );
  }

  return (
    <div className={inset ? "mt-2.5 pl-6" : "mt-2.5"}>
      <div
        className="relative aspect-square w-full max-w-[20rem] overflow-hidden rounded-[2px] border border-exam-text/60 bg-white bg-cover bg-center"
        style={background ? { backgroundImage: `url(${background})` } : undefined}
      >
        <canvas
          ref={canvas}
          width={SIZE}
          height={SIZE}
          aria-label={`${label} 그림 칸 — 누른 채로 움직여 그립니다`}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className={`absolute inset-0 h-full w-full touch-none ${eraser ? "cursor-cell" : "cursor-crosshair"}`}
        />
      </div>
      <div className="mt-2 flex max-w-[20rem] items-center gap-1.5 font-sans text-[12px]">
        <button
          type="button"
          onClick={() => setEraser(false)}
          aria-pressed={!eraser}
          className={`rounded-[2px] border px-2.5 py-1 ${!eraser ? "border-exam-text font-bold text-exam-text" : "border-exam-line text-exam-muted"}`}
        >
          펜
        </button>
        <button
          type="button"
          onClick={() => setEraser(true)}
          aria-pressed={eraser}
          className={`rounded-[2px] border px-2.5 py-1 ${eraser ? "border-exam-text font-bold text-exam-text" : "border-exam-line text-exam-muted"}`}
        >
          지우개
        </button>
        <button
          type="button"
          onClick={clear}
          className="ml-auto rounded-[2px] border border-exam-line px-2.5 py-1 text-exam-muted hover:text-exam-text"
        >
          모두 지우기
        </button>
      </div>
    </div>
  );
}
