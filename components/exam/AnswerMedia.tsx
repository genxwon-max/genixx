"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type SVGProps,
} from "react";
import { joinUpload, splitUpload } from "@/lib/exam";
import { dropMedia, saveMedia, useMediaUrl } from "@/lib/answerMedia";
import { shrinkImage } from "@/lib/productStore";

/**
 * 소리와 사진을 다루는 칸 — 듣기(ListenClip) · 음성 입력(DictateBar · DictateButton) ·
 * 사진 올리기(ImageAnswer).
 *
 * 셋 다 고딕으로 적는다. 발문과 보기는 시험지의 글이지만 여기 단추와 안내는 화면이 하는
 * 말이다(서술형의 글자 수 표시와 같은 규칙).
 */

const clock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const box =
  "relative z-20 rounded-[2px] border border-exam-line bg-white px-4 py-3.5 font-sans text-exam-text";
const btn =
  "inline-flex h-10 shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-[2px] border px-4 text-[13px] font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-exam-text";
const btnInk = `${btn} border-exam-text bg-exam-text text-white hover:bg-exam-text/90`;
const btnLine = `${btn} border-exam-line bg-white text-exam-text hover:border-exam-muted hover:bg-exam-raised disabled:cursor-default disabled:opacity-50 disabled:hover:border-exam-line disabled:hover:bg-white`;
const note = "text-[12px] leading-relaxed text-exam-muted";

/* ───────────────────────── 듣기 ───────────────────────── */

/**
 * 음성을 듣는 단추 — 음성 파일이 있는 자료 · 문항에 선다.
 *
 * 브라우저의 재생 막대를 그대로 두지 않는다. 브라우저마다 모양이 다르고, 내려받기 · 재생
 * 속도 같은 시험지에 없어야 할 메뉴가 딸려 온다.
 *
 * 단추를 button으로 두지 않는 까닭 — 해석 화면은 문항을 fieldset disabled로 잠근다. 답은
 * 잠겨야 하지만 자료는 다시 들을 수 있어야 한다.
 */
export function ListenClip({
  src,
  label = "듣기",
}: {
  src: string;
  /** 처음 누르기 전의 단추 이름 */
  label?: string;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(0);
  const [heard, setHeard] = useState(false);
  const [failed, setFailed] = useState(false);

  const total = length;
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setFailed(true));
    else a.pause();
  };

  return (
    <div className={`${box} flex items-center gap-3`}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setLength(d);
        }}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setHeard(true);
          setAt(0);
        }}
        onError={() => setFailed(true)}
      />
      <span
        role="button"
        tabIndex={0}
        aria-pressed={playing}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          toggle();
        }}
        className={`${btnInk} min-w-[7.5rem]`}
      >
        {playing ? <PauseIcon className="h-4 w-4" /> : <SpeakerIcon className="h-4 w-4" />}
        {playing ? "일시정지" : at > 0 ? "이어서 듣기" : heard ? "다시 듣기" : label}
      </span>
      {failed ? (
        <p className={note}>음성을 재생하지 못했습니다. 잠시 후 다시 눌러 주세요.</p>
      ) : (
        <>
          <span aria-hidden className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-exam-line">
            <span
              className="block h-full bg-exam-text"
              style={{ width: `${total ? Math.min(100, (at / total) * 100) : 0}%` }}
            />
          </span>
          <span className="shrink-0 text-[12px] tabular-nums text-exam-muted">
            {clock(at)}
            {total > 0 && ` / ${clock(total)}`}
          </span>
        </>
      )}
    </div>
  );
}

/* ───────────────────────── 음성 입력 ───────────────────────── */

/* 브라우저의 음성 인식(Web Speech API) — 타입이 표준 lib에 없어 쓰는 만큼만 적는다 */
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type Recognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function recognizerOf(): (new () => Recognizer) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, (new () => Recognizer) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const speechError = (code: string) => {
  if (code === "not-allowed" || code === "service-not-allowed")
    return "마이크 사용이 차단되어 있습니다. 주소창 왼쪽의 마이크 권한을 허용한 뒤 다시 눌러 주세요.";
  if (code === "audio-capture")
    return "마이크를 찾지 못했습니다. 마이크가 연결되어 있는지 확인해 주세요.";
  if (code === "network") return "음성을 글로 바꾸지 못했습니다. 인터넷 연결을 확인해 주세요.";
  return "음성 입력을 시작하지 못했습니다. 잠시 후 다시 눌러 주세요.";
};

/** 지금 듣고 있는 칸을 멈추는 손잡이 — 마이크는 하나라 한 번에 한 칸만 듣는다 */
let stopActive: (() => void) | null = null;

/**
 * 듣고 있는 음성 입력을 멈추고 마친다 — 「다음」 · 「이전」 · 문항 이동판이 화면을 넘기기 전에 부른다.
 * 멈춘 때까지 말한 것은 그대로 답 칸에 들어간다(그만 듣기만 한다 — 버리지 않는다).
 */
export const finishDictation = () => stopActive?.();

const subscribeNever = () => () => {};

/**
 * 이 문항에 음성 입력을 세우는가 — 문항 출제에서 문항마다 「음성 입력」을 체크한다(2026-12-04 요청).
 * 꺼 두면 그 문항의 글 칸에 「음성 입력」 단추가 서지 않는다. 부르는 쪽이 감싸지 않으면 켠 것으로 본다.
 */
const DictateContext = createContext(true);
export const DictateOn = DictateContext.Provider;

/** 이미 쓴 글 뒤에 말한 것을 잇는다 */
export const addSpoken = (written: string, spoken: string) =>
  written && !/\s$/.test(written) ? `${written} ${spoken}` : written + spoken;

/**
 * 음성 입력 — 말한 것을 글로 바꿔(STT) 답 칸에 넣는다.
 *
 * 녹음을 답으로 내는 것이 아니다. 답은 여전히 글이고, 손으로 치는 대신 말로 적을 뿐이라
 * 받아 적힌 글은 아이가 그대로 고칠 수 있다. 말이 한 마디 끝날 때마다 onText로 넘긴다.
 *
 * 음성 인식이 없는 브라우저(파이어폭스)에서는 supported가 false다 — 단추를 세우지 않는다.
 * 출제에서 음성 입력을 끈 문항(DictateOn false)도 단추를 세우지 않는다.
 *
 * 「멈추기」를 누르지 않고 다음 문항으로 넘어가도 저절로 멈추고 마친다 — 칸이 내려갈 때 그만
 * 듣되(stop) 버리지는 않아(abort가 아니다), 그때까지 말한 것이 답 칸에 들어간다.
 */
export function useDictation(onText: (text: string) => void) {
  const enabled = useContext(DictateContext);
  const canListen = useSyncExternalStore(
    subscribeNever,
    () => recognizerOf() !== null,
    () => false,
  );
  const supported = enabled && canListen;
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  /** 한 번 듣고 멈췄다 — 「음성 입력을 마쳤습니다」 */
  const [finished, setFinished] = useState(false);
  const rec = useRef<Recognizer | null>(null);
  /* 듣는 동안에도 답이 바뀐다 — 받아 적을 때는 맨 마지막 것에 잇는다 */
  const latest = useRef(onText);
  useEffect(() => {
    latest.current = onText;
  });

  /* 다른 문항으로 넘어가면 그만 듣고 마친다 — 말한 것은 버리지 않는다 */
  useEffect(() => () => rec.current?.stop(), []);

  const start = () => {
    const Ctor = recognizerOf();
    if (!Ctor) return;
    stopActive?.();
    const r = new Ctor();
    const halt = () => r.stop();
    r.lang = "ko-KR";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let done = "";
      let heard = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) done += res[0].transcript;
        else heard += res[0].transcript;
      }
      if (done.trim()) latest.current(done.trim());
      setInterim(heard);
    };
    r.onerror = (e) => {
      /* 말없이 지나간 것 · 우리가 멈춘 것은 문제가 아니다 */
      if (e.error !== "no-speech" && e.error !== "aborted") setError(speechError(e.error));
    };
    r.onend = () => {
      if (rec.current === r) rec.current = null;
      if (stopActive === halt) stopActive = null;
      setListening(false);
      setInterim("");
      setFinished(true);
    };
    try {
      r.start();
    } catch {
      setError(speechError(""));
      return;
    }
    rec.current = r;
    stopActive = halt;
    setError("");
    setFinished(false);
    setListening(true);
  };

  return {
    supported,
    listening,
    interim,
    error,
    finished,
    toggle: () => (listening ? rec.current?.stop() : start()),
  };
}

/**
 * 음성 입력 단추 — 긴 글 칸 아래(DictateBar)와 문장 안 빈칸 옆(DictateButton)이 **같은 크기**다
 * (2026-12-04 요청). 녹음 단추처럼 움직인다 — 「음성 입력」을 누르면 붉은 「■ 멈추기」가 되고,
 * 멈추면 다시 「음성 입력」으로 돌아온다.
 */
const btnMic =
  "inline-flex h-7 shrink-0 cursor-pointer select-none items-center justify-center gap-1 whitespace-nowrap rounded-[2px] border px-2.5 align-middle text-[12px] font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-exam-text";
const micIdle = `${btnMic} border-exam-line bg-white text-exam-text hover:border-exam-muted hover:bg-exam-raised`;
const micOn = `${btnMic} border-rose-600 bg-rose-600 text-white hover:bg-rose-700`;

function MicButton({
  d,
  label,
  keepFocus = false,
}: {
  d: ReturnType<typeof useDictation>;
  label?: string;
  /** 문장 안 빈칸 옆 단추 — 누르는 순간 빈칸의 초점을 빼앗지 않는다(어느 빈칸에 받아 적는지가 그 초점이다) */
  keepFocus?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={d.toggle}
      onMouseDown={keepFocus ? (e) => e.preventDefault() : undefined}
      aria-pressed={d.listening}
      aria-label={`${label ? `${label} ` : ""}${d.listening ? "음성 입력 멈추기" : "음성 입력"}`}
      className={d.listening ? micOn : micIdle}
    >
      {d.listening ? <StopIcon className="h-3.5 w-3.5" /> : <MicIcon className="h-3.5 w-3.5" />}
      {d.listening ? "멈추기" : "음성 입력"}
    </button>
  );
}

/**
 * 긴 글 칸 아래의 음성 입력 줄 — 왼쪽에 단추와 듣는 중인 말, 오른쪽에 글자 수(children).
 */
export function DictateBar({
  onText,
  children,
}: {
  onText: (text: string) => void;
  children?: ReactNode;
}) {
  const d = useDictation(onText);
  return (
    <div className="relative z-20 mt-2 font-sans">
      <div className="flex items-center gap-3">
        {d.supported && <MicButton d={d} />}
        {d.listening ? (
          <p role="status" className="flex min-w-0 items-center gap-2 text-[12px] text-exam-muted">
            <span aria-hidden className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-rose-600" />
            <span className="truncate">{d.interim || "음성 입력 중입니다. 말하면 글로 입력됩니다."}</span>
          </p>
        ) : (
          d.supported && (
            <p role="status" className={`min-w-0 ${note}`}>
              {d.finished ? "음성 입력을 마쳤습니다. 입력된 글은 고칠 수 있습니다." : "말로 답하면 글로 입력됩니다."}
            </p>
          )
        )}
        <p className="ml-auto shrink-0 text-[12px] tabular-nums text-exam-muted">{children}</p>
      </div>
      {d.error && (
        <p role="alert" className="mt-2 text-[12px] font-bold text-rose-600">
          {d.error}
        </p>
      )}
    </div>
  );
}

/** 괄호 칸 옆의 음성 입력 단추 — 짧은 칸 · 쓰는 칸 */
export function DictateButton({
  onText,
  label,
  compact = false,
}: {
  onText: (text: string) => void;
  /** 칸 이름 — 낭독기가 어느 칸의 단추인지 읽는다 */
  label?: string;
  /**
   * 문장 안 빈칸 옆에 붙인다(답 칸 표지 문항의 SlotStem). 단추 크기는 긴 글 칸 아래의 것과 같다.
   * 글자는 그대로 「음성 입력」이다(2026-10-09 아이콘만 두던 것을 글자로 바꾼 약속).
   */
  compact?: boolean;
}) {
  const d = useDictation(onText);
  if (!d.supported) return null;
  return (
    <span className={`relative z-20 shrink-0 font-sans ${compact ? "mx-1 inline-block" : "ml-auto"}`}>
      <MicButton d={d} label={label} keepFocus={compact} />
      {d.error && (
        <span
          role="alert"
          className="absolute right-0 top-full z-10 mt-1 w-60 rounded-[2px] border border-rose-300 bg-white px-2.5 py-2 text-[12px] font-bold leading-relaxed text-rose-600"
        >
          {d.error}
        </span>
      )}
    </span>
  );
}

/* ───────────────────────── 사진 올리기 ───────────────────────── */

/** 올린 사진의 긴 변(px) — 공책 글씨가 읽힐 만큼 */
const PHOTO_MAX_PX = 1600;

/**
 * 사진으로 답하는 칸 — 종이에 쓰거나 그린 것을 찍어 올린다.
 *
 * 사진은 한 문항에 한 장이다. 원본을 그대로 담지 않고 긴 변을 줄여 담는다 — 휴대폰 사진은
 * 한 장이 수 MB라 몇 문항만 올려도 저장소가 찬다.
 */
export function ImageAnswer({
  value,
  onAnswer,
  readOnly = false,
}: {
  value: number | string | undefined;
  onAnswer: (value: string) => void;
  /**
   * 올린 사진만 보여 준다 — 바꾸기 · 삭제 단추와 안내 줄을 걷는다.
   * 정답과 해설의 「답안 풀이 보기」 창이 쓴다. 이미 낸 답이라 고칠 것이 없다.
   */
  readOnly?: boolean;
}) {
  const saved = splitUpload(value);
  const { url, missing } = useMediaUrl(saved?.key ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (readOnly) {
    return (
      <div className="mt-7">
        <div className={box}>
          {!saved ? (
            <p className={note}>사진을 올리지 않았습니다.</p>
          ) : url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={url}
              alt="올린 사진"
              draggable={false}
              className="mx-auto max-h-[28rem] w-auto max-w-full rounded-[2px] border border-exam-line"
            />
          ) : (
            <p className={note}>
              {missing
                ? "올린 사진을 이 기기에서 찾을 수 없습니다."
                : "사진을 불러오는 중입니다."}
            </p>
          )}
        </div>
      </div>
    );
  }

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("사진 파일만 올릴 수 있습니다. (JPG · PNG 등)");
      return;
    }
    setBusy(true);
    try {
      const small = await (await fetch(await shrinkImage(file, PHOTO_MAX_PX))).blob();
      const key = await saveMedia(small);
      onAnswer(joinUpload({ media: "image", key }));
      if (saved) dropMedia(saved.key);
    } catch {
      setError("사진을 올리지 못했습니다. 다른 사진으로 다시 올려 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (saved) dropMedia(saved.key);
    onAnswer("");
  };

  /* 파일 칸은 숨기고 이름표를 단추처럼 세운다 — 잠긴 화면(fieldset disabled)에서는 칸이
     잠겨 눌러도 열리지 않는다 */
  const picker = (text: string, ink: boolean) => (
    <label
      className={`${ink ? btnInk : btnLine} has-[:disabled]:cursor-default has-[:disabled]:opacity-50`}
    >
      <CameraIcon className="h-4 w-4" />
      {busy ? "올리는 중" : text}
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        className="sr-only"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );

  return (
    <div className="mt-7">
      <div className={box}>
        {saved ? (
          <div className="space-y-3">
            {url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={url}
                alt="올린 사진"
                draggable={false}
                className="mx-auto max-h-[22rem] w-auto max-w-full rounded-[2px] border border-exam-line"
              />
            ) : (
              <p className={note}>
                {missing
                  ? "올린 사진을 이 기기에서 찾을 수 없습니다. 다시 올려 주세요."
                  : "사진을 불러오는 중입니다."}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {picker("사진 바꾸기", false)}
              <button type="button" onClick={remove} disabled={busy} className={btnLine}>
                삭제
              </button>
              <span className="ml-auto text-[12px] font-bold text-emerald-700">
                사진을 올렸습니다
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            {picker("사진 올리기", true)}
            <p className={note}>종이에 쓰거나 그린 것을 찍어서 올리세요.</p>
          </div>
        )}
      </div>
      <Hint error={error}>사진은 한 장만 올릴 수 있습니다. 글씨가 잘 보이게 찍어 주세요.</Hint>
    </div>
  );
}

/* ───────────────────────── 조각 ───────────────────────── */

/** 칸 아래 한 줄 — 안내이거나, 방금 생긴 문제 */
function Hint({ error, children }: { error: string; children: ReactNode }) {
  return error ? (
    <p role="alert" className="relative z-20 mt-2 font-sans text-[12px] font-bold text-rose-600">
      {error}
    </p>
  ) : (
    <p className={`relative z-20 mt-2 font-sans ${note}`}>{children}</p>
  );
}

const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function SpeakerIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

function PauseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <path d="M8 5v14M16 5v14" />
    </svg>
  );
}

export function StopIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <rect x="6" y="6" width="12" height="12" rx="1" />
    </svg>
  );
}

export function MicIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function CameraIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}
