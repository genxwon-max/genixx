"use client";

import { LEVELS, bandOfGrade, cardPoints, subskillsOf, talents, type Level, type TalentId } from "./blueprint";
import { splitPastedItem } from "./choicePaste";
import { textbookUnits, unitNoOf, termOf } from "./curriculumUnits";
import { importDocument, IMPORT_ACCEPT } from "./docImport";
import { difficulties, type ItemDraft, type ItemType, type Question } from "./itemStore";

/**
 * 원안지 파일 → 문항 초안 (2026-11-26 요청 「원안지를 업로드하면 그에 맞게 문항이 등록되도록」).
 *
 * 출제위원은 종이 양식 「Genixx 지필 진단 문항 출제 원안지 양식」(2026-10-22 최종)을 한글 · 워드로
 * 채워 보낸다. 문항 상세의 칸이 그 양식의 ① ~ ⑬과 하나씩 맞으므로(app/(admin2)/admin2/items/[id]/
 * QuestionEditor.tsx), 파일의 칸을 그대로 옮겨 담으면 된다.
 *
 * ── 읽는 순서 ──
 *   1) 문서를 글 줄로 편다 — lib/docImport.ts가 .hwpx · .docx를 HTML로 바꾸고, 표는 칸마다 줄로 푼다.
 *      (표의 「이름 칸 | 값 칸」이든, 「① 문항 ID: …」처럼 문단으로 쓴 것이든 같은 줄 차례가 된다)
 *   2) 줄 맨 앞의 칸 이름(① 문항 ID · ② 대상·교과·단원 · ③ 인지단계 … ⑬ 이 문항의 특성)을 찾아
 *      그 아래 줄을 다음 칸 이름까지 그 칸의 값으로 모은다.
 *   3) ① · ②는 세트가 통째로 쥐는 칸, ③ ~ ⑬은 문항마다의 칸이다. 같은 칸이 다시 나오면 다음 문항,
 *      ① 문항 ID가 다시 나오면 다음 원안지다 — 한 파일에 원안지를 여러 장 이어 붙여도 된다.
 *      「1. 문항 S1」 같은 머리 줄도 다음 문항의 시작으로 본다.
 *   4) 「Ⅱ. 제출 전 자가 체크리스트」부터는 읽지 않는다 — 체크는 출제위원이 콘솔에서 직접 짚는다.
 *
 * ── 체크 칸 ──
 * 인지단계 · 형식 · 난이도 · 그림 사양처럼 고르는 칸은 고른 표시(■ ☑ ✔ ▣ ● √ 등)가 바로 앞에 붙은
 * 것을 고른 값으로 본다. 표시 없이 하나만 적혀 있으면 그것을 고른 것으로 본다.
 *
 * 그림은 옮기지 않는다 — 문항 상세에서 붙인다. 몇 장을 건너뛰었는지 알려 준다.
 * ① 문항 ID도 옮기지 않는다 — 콘솔이 늘 제 규칙으로 다시 매긴다(itemStore withCodes).
 * 들어온 문항은 모두 작성 중(draft)이다. 제출은 사람이 문항 상세를 열어 체크리스트를 짚고 한다.
 */

export const WONAN_ACCEPT = IMPORT_ACCEPT;

/** 읽은 문항 하나 — 지시문(lead)은 지문과 갈라 들고 간다. 문항 상세의 「지시문」 칸에 선다 */
export type WonanDraft = Partial<ItemDraft> & { lead?: string };

export type WonanResult = {
  /** 저장할 문항 초안 — itemStore의 importItems로 넣는다 */
  drafts: WonanDraft[];
  warnings: string[];
};

/* ───────────────────────── 칸 이름 ───────────────────────── */

type FieldId =
  | "id"
  | "place"
  | "level"
  | "tagA"
  | "tagB"
  | "format"
  | "body"
  | "figure"
  | "answer"
  | "examples"
  | "perspective"
  | "wrong"
  | "trait"
  | "lead"
  | "passage";

/** 세트가 통째로 쥐는 칸 — 나머지는 문항마다 */
const SHARED: FieldId[] = ["id", "place", "lead", "passage"];

/**
 * 줄 맨 앞의 칸 이름. 번호(①…)가 없어도 알아보지만, 「문항」 · 「그림」처럼 본문에도 흔한 말로
 * 시작하는 칸은 번호가 있거나 이름이 끝까지 맞을 때만 칸으로 본다.
 */
const LABELS: { id: FieldId; re: RegExp }[] = [
  { id: "id", re: /^①?\s*문항\s*ID/i },
  { id: "place", re: /^②?\s*대상\s*[·・,/]?\s*교과\s*[·・,/]?\s*단원|^②\s*대상(\s*[·・,/]?\s*교과)?/ },
  { id: "level", re: /^③?\s*인지\s*단계/ },
  { id: "tagA", re: /^④?\s*Tag\s*A(\s*[(（]\s*학력\s*[)）])?/i },
  { id: "tagB", re: /^⑤?\s*Tag\s*B(\s*[(（]\s*재능\s*[)）])?/i },
  { id: "format", re: /^⑥?\s*형식\s*[·・,/]?\s*배점(\s*[·・,/]?\s*난이도)?|^⑥\s*형식/ },
  { id: "body", re: /^⑦\s*문항(\s*S[1-4])?(\s*[(（][^)）]*[)）])?/ },
  { id: "figure", re: /^⑧?\s*그림\s*[·・,/]?\s*삽화\s*사양|^⑧\s*그림(\s*[·・,/]?\s*삽화)?/ },
  { id: "answer", re: /^⑨?\s*정답\s*[·・및]?\s*채점\s*기준/ },
  { id: "examples", re: /^⑩?\s*인정\s*[·・/]?\s*불인정\s*예?(\s*[(（][^)）]*[)）])?/ },
  { id: "perspective", re: /^⑪?\s*재능\s*평가\s*관점/ },
  { id: "wrong", re: /^⑫?\s*오답\s*설계\s*의도/ },
  { id: "trait", re: /^⑬?\s*이\s*문항의\s*특성/ },
];

/** 세트의 공통 칸 — 첫 문항 앞에서만 칸으로 본다(문항 안의 〈보기〉 상자와 헷갈리지 않게) */
const SHARED_LABELS: { id: FieldId; re: RegExp }[] = [
  { id: "lead", re: /^(공통\s*)?지시문/ },
  { id: "passage", re: /^(보기\s*[·・/]\s*지문|공통\s*지문|지문)(?=\s*[:：]|\s*$)/ },
];

/** 「1. 문항 S1」 · 「2) 문항 S3」 */
const HEADING = /^\d+\s*[.)]\s*문항\s*(S[1-4])\s*$/;
/** 체크리스트 — 여기서부터는 읽지 않는다 */
const CHECKLIST = /^Ⅱ\s*[.．]/;

/* ───────────────────────── 문서 → 줄 ───────────────────────── */

function textOf(el: Element): string {
  const c = el.cloneNode(true) as Element;
  for (const br of Array.from(c.querySelectorAll("br"))) br.replaceWith("\n");
  return c.textContent ?? "";
}

/** 문서 HTML을 줄로 편다. 빈 문단은 빈 줄로 남긴다 — 지문의 연 · 문단을 가르는 자리다 */
function linesOf(html: string): { lines: string[]; images: number } {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const lines: string[] = [];
  let images = 0;
  const push = (text: string) => {
    for (const l of text.replace(/ /g, " ").split("\n")) lines.push(l.replace(/[ \t]+/g, " ").trim());
  };
  const walk = (el: Element) => {
    images += el.querySelectorAll("img").length;
    const tag = el.tagName.toLowerCase();
    if (tag === "table") {
      for (const tr of Array.from(el.querySelectorAll("tr"))) {
        for (const cell of Array.from(tr.children)) {
          push(textOf(cell));
          lines.push("");
        }
      }
    } else if (tag === "section") {
      /* 한 칸짜리 표 = 〈보기〉 상자 */
      lines.push("〈보기〉");
      for (const p of Array.from(el.children)) push(textOf(p));
    } else if (tag === "ul" || tag === "ol") {
      for (const li of Array.from(el.children)) push(textOf(li));
    } else {
      push(textOf(el));
    }
  };
  for (const el of Array.from(doc.body.children)) {
    /* 그림만 든 문단은 셈만 하고 줄로 두지 않는다 */
    if (el.tagName === "P" && el.querySelector("img") && !(el.textContent ?? "").trim()) {
      images += 1;
      continue;
    }
    walk(el);
  }
  return { lines, images };
}

/* ───────────────────────── 줄 → 칸 ───────────────────────── */

type Fields = Partial<Record<FieldId, string[]>>;
type RawQuestion = { fields: Fields; heading?: Level };
type RawItem = { shared: Fields; questions: RawQuestion[] };

function matchLabel(line: string, inQuestion: boolean) {
  for (const l of LABELS) {
    const m = l.re.exec(line);
    if (m) return { id: l.id, rest: line.slice(m[0].length) };
  }
  if (!inQuestion) {
    for (const l of SHARED_LABELS) {
      const m = l.re.exec(line);
      if (m) return { id: l.id, rest: line.slice(m[0].length) };
    }
  }
  return null;
}

/** 칸 이름 뒤의 군더더기 — 「(2개 이상)」 · 「:」 */
const tidyRest = (s: string) => s.replace(/^\s*[(（][^)）]*[)）]/, "").replace(/^\s*[:：|]\s*/, "").trim();

function collect(lines: string[]): RawItem[] {
  const items: RawItem[] = [];
  let item: RawItem | null = null;
  let q: RawQuestion | null = null;
  let into: string[] | null = null;
  let stopped = false;

  const newItem = () => {
    item = { shared: {}, questions: [] };
    items.push(item);
    q = null;
  };
  const newQuestion = (heading?: Level) => {
    if (!item) newItem();
    q = { fields: {}, heading };
    item!.questions.push(q);
  };

  for (const line of lines) {
    const label = line ? matchLabel(line, q !== null) : null;
    if (CHECKLIST.test(line)) {
      stopped = true;
      into = null;
      continue;
    }
    if (stopped && label?.id !== "id") continue;

    const head = HEADING.exec(line);
    if (head) {
      stopped = false;
      /* 머리 줄 바로 뒤에 칸이 아직 하나도 없는 문항이 서 있으면 그 문항의 단계로 쓴다 */
      const cur = q as RawQuestion | null;
      if (cur && Object.keys(cur.fields).length === 0) cur.heading = head[1] as Level;
      else newQuestion(head[1] as Level);
      into = null;
      continue;
    }

    if (label) {
      stopped = false;
      const shared = SHARED.includes(label.id);
      if (shared) {
        const it = item as RawItem | null;
        /* ① 문항 ID가 다시 나오면 다음 원안지. 문항을 읽은 뒤의 ②도 그렇다 */
        if (!it || it.shared[label.id] || (label.id === "id" && it.questions.length > 0) ||
            (label.id === "place" && it.questions.length > 0)) {
          newItem();
        }
        into = (item as unknown as RawItem).shared[label.id] = [];
      } else {
        const cur = q as RawQuestion | null;
        if (!cur || cur.fields[label.id]) newQuestion();
        into = (q as unknown as RawQuestion).fields[label.id] = [];
      }
      const rest = tidyRest(label.rest);
      if (rest) into.push(rest);
      continue;
    }

    if (into) into.push(line);
  }
  return items.filter((i) => i.questions.length > 0 || Object.keys(i.shared).length > 0);
}

/* ───────────────────────── 칸 → 값 ───────────────────────── */

/** 줄들을 한 덩이 글로 — 앞뒤 빈 줄을 걷고, 이어진 빈 줄은 하나로 */
function join(lines: string[] | undefined): string {
  if (!lines) return "";
  return lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const CHECKED = "■☑☒✔✓▣●◼√✅";
const UNCHECKED = "□☐○◻";

/**
 * 고르는 칸에서 고른 것. 표시가 붙은 것 → 그것, 표시가 하나도 없고 하나만 적혔으면 그것.
 * options는 [값, 찾을 글자들] — 앞에 놓인 것을 먼저 본다(「아주 쉬움」을 「쉬움」보다 먼저).
 */
function picked<T>(text: string, options: [T, string[]][]): T | null {
  const marks = new RegExp(`[${CHECKED}${UNCHECKED}]|\\[[ vVxXoO✓]?\\]|\\([ vVxXoO✓]?\\)`);
  const hasMarks = marks.test(text);
  const seen: T[] = [];
  const taken: [number, number][] = [];
  for (const [value, words] of options) {
    for (const w of words) {
      let from = 0;
      for (;;) {
        const at = text.indexOf(w, from);
        if (at < 0) break;
        from = at + w.length;
        /* 더 긴 이름에 이미 먹힌 자리(「아주 쉬움」 안의 「쉬움」)는 건너뛴다 */
        if (taken.some(([s, e]) => at >= s && at < e)) continue;
        taken.push([at, at + w.length]);
        const before = text.slice(Math.max(0, at - 4), at);
        const after = text.slice(at + w.length, at + w.length + 3);
        const on =
          new RegExp(`[${CHECKED}]\\s*$`).test(before) ||
          /[[(][vVxXoO✓][\])]\s*$/.test(before) ||
          /^\s*[[(][vVxXoO✓][\])]/.test(after);
        if (on) return value;
        if (!seen.includes(value)) seen.push(value);
      }
    }
  }
  return !hasMarks && seen.length === 1 ? seen[0] : null;
}

const CODE = /\[\s*\d{1,2}\s*[가-힣]{1,3}\s*\d{2}\s*-\s*\d{2}\s*\]/;
const SUBSKILL = /\b(LANG|MATH|SPAT|NATU|INTRA)-\d{2}\b/;

const squash = (v: string) => v.replace(/[\s·・\-_]/g, "").toLowerCase();
function talentOf(text: string): TalentId | null {
  const v = squash(text);
  if (!v) return null;
  return (
    talents.find((t) => [t.name, t.id, t.en].some((x) => squash(x) === v))?.id ??
    talents.find((t) => v.includes(squash(t.name)))?.id ??
    null
  );
}

/** 한 칸 안의 작은 이름(「학습 요소」 · 「출제 의도」)으로 줄을 가른다. 이름이 없는 줄은 "" 아래 */
function subParts(lines: string[], names: Record<string, RegExp>): Record<string, string[]> {
  const out: Record<string, string[]> = { "": [] };
  let cur = "";
  for (const line of lines) {
    const hit = Object.entries(names).find(([, re]) => re.test(line));
    if (hit) {
      cur = hit[0];
      out[cur] = out[cur] ?? [];
      const rest = line.replace(hit[1], "").replace(/^\s*[:：)\]]\s*/, "").trim();
      if (rest) out[cur].push(rest);
    } else {
      out[cur] = out[cur] ?? [];
      out[cur].push(line);
    }
  }
  return out;
}

const TYPE_WORDS: [ItemType, string[]][] = [
  ["choice", ["선택형", "객관식", "선다형"]],
  ["ox", ["OX", "진위형"]],
  ["short", ["단답형", "완성형"]],
  ["descriptive", ["서술형"]],
  ["essay", ["논술형"]],
  ["image", ["이미지 첨부", "그림 첨부"]],
];

/** 발문으로 끝나는 줄 — 「?」 · 「~시오.」 · 「~세요.」 */
const ASKS = /([?？]|시오\s*[.。]?|세요\s*[.。]?|인가요\s*[?？]?)\s*$/;

function buildQuestion(raw: RawQuestion, n: number, single: boolean, warn: (s: string) => void) {
  const f = raw.fields;
  const tag = `문항 ${n + 1}`;

  /* ③ 인지단계 */
  const levelText = join(f.level);
  const level =
    picked<Level>(levelText, LEVELS.map((l) => [l, [l]])) ??
    raw.heading ??
    (/S([1-4])/.exec(join(f.body))?.[0] as Level | undefined) ??
    null;
  if (!level) warn(`${tag}: ③ 인지단계에서 고른 단계를 찾지 못해 S1로 두었습니다.`);
  const lv: Level = level ?? "S1";

  /* ④ Tag A */
  const tagALines = f.tagA ?? [];
  const tagA = subParts(tagALines, {
    code: /^(성취\s*기준(\s*코드)?)/,
    detail: /^(학습\s*요소)/,
    intent: /^(출제\s*의도)/,
    check: new RegExp(`^[\\s${CHECKED}${UNCHECKED}]*(NCIC|2022)`),
  });
  const tagAText = tagALines.join("\n");
  const codeMatch = CODE.exec(tagAText);
  const standardCode = codeMatch ? codeMatch[0].replace(/\s+/g, "") : "";
  let standardText = "";
  if (codeMatch) {
    const line = tagALines.find((l) => CODE.test(l)) ?? "";
    standardText = line
      .slice(line.search(CODE) + (CODE.exec(line)?.[0].length ?? 0))
      .replace(/^\s*[:：\-–—)]\s*/, "")
      .trim();
    if (!standardText) {
      const i = tagALines.findIndex((l) => CODE.test(l));
      const next = tagALines[i + 1];
      if (next && !/^(학습\s*요소|출제\s*의도|NCIC|2022)/.test(next)) standardText = next.trim();
    }
  } else if (tagALines.some((l) => l.trim())) {
    warn(`${tag}: ④ Tag A에서 성취기준 코드([4국05-01] 꼴)를 찾지 못했습니다.`);
  }
  const markOn = (word: RegExp) =>
    tagALines.some((l) => word.test(l) && new RegExp(`[${CHECKED}]|\\[[vVxXoO✓]\\]|\\([vVxXoO✓]\\)`).test(l));

  /* ⑤ Tag B */
  const tagBText = join(f.tagB);
  const subskill = SUBSKILL.exec(tagBText)?.[0] ?? "";
  const bracket = /재능\s*[:：]?\s*[[【(〔]([^\]】)〕]+)[\]】)〕]/.exec(tagBText)?.[1]?.trim() ?? "";
  const talentText = bracket || talents.find((t) => tagBText.includes(t.name))?.name || "";
  const talent: TalentId =
    (subskill ? (subskill.split("-")[0] as TalentId) : null) ?? talentOf(talentText) ?? "LANG";

  /* ⑥ 형식 · 배점 · 난이도 */
  const formatText = join(f.format);
  const typePicked = picked<ItemType>(formatText, TYPE_WORDS);
  const points = Number(/(\d+)\s*점/.exec(formatText)?.[1] ?? 0) || cardPoints[lv];
  const bWords: [number, string[]][] = [...difficulties]
    .sort((a, b) => b.label.length - a.label.length)
    .map((d) => [d.b, [d.label]]);
  let b = picked<number>(formatText, bWords);
  const bNum = /b\s*[=:：]?\s*(-?\d+(?:\.\d+)?)/i.exec(formatText);
  if (b === null && bNum) {
    const v = Number(bNum[1]);
    b = difficulties.reduce((best, d) => (Math.abs(d.b - v) < Math.abs(best - v) ? d.b : best), difficulties[0].b);
  }

  /* ⑦ 문항 */
  const bodyLines = f.body ?? [];
  const bodyText = join(bodyLines);
  const split = splitPastedItem(bodyText);
  let type: ItemType = typePicked ?? (split ? "choice" : /\{서술형\d*\}/.test(bodyText) ? "descriptive" : /\[정답\d*\]/.test(bodyText) ? "short" : "choice");
  if (split && type !== "choice" && type !== "ox") type = "choice";
  let before = split ? split.stem : bodyText;
  let passage = "";
  if (single) {
    /* 단일 문항은 지문이 ⑦ 칸 맨 위에 함께 있다 — 마지막 발문 줄부터를 발문으로, 그 앞을 지문으로 */
    const ls = before.split("\n");
    let at = -1;
    for (let i = ls.length - 1; i >= 0; i--) {
      if (ASKS.test(ls[i]) && !/^〈보기〉/.test(ls[i])) {
        at = i;
        break;
      }
    }
    if (at < 0) at = ls.length - 1;
    /* 발문 바로 위가 〈보기〉 상자면 상자도 발문 쪽에 둔다 — 지문이 아니라 이 물음에 딸린 것 */
    while (at > 0 && ls[at - 1].trim() === "") at -= 1;
    passage = ls.slice(0, at).join("\n").trim();
    before = ls.slice(at).join("\n").trim();
  }
  if (!bodyText) warn(`${tag}: ⑦ 문항 칸이 비어 있습니다.`);

  /* ⑨ 정답 · 채점 기준 */
  const ansLines = f.answer ?? [];
  const ans = subParts(ansLines, {
    answer: /^(정답|답)(?=\s*[:：]|\s*[①-⑥]|\s*$)/,
    explain: /^(모범\s*답안|해설|예시\s*답안)/,
    rubric: /^(채점\s*기준|부분\s*점수|채점)/,
  });
  let answer = split?.answer ?? null;
  const ansText = join(ans.answer ?? []) || ansLines.join("\n");
  if (answer === null && (type === "choice" || type === "ox")) {
    const m = /[①-⑥]/.exec(ansText);
    if (m) answer = "①②③④⑤⑥".indexOf(m[0]);
    else if (type === "ox") answer = /아니|X|×/.test(ansText) ? 1 : /맞|O|○/.test(ansText) ? 0 : null;
  }
  if (answer === null && (type === "choice" || type === "ox") && ansLines.length > 0) {
    warn(`${tag}: ⑨에서 정답 번호를 찾지 못했습니다. 문항 상세에서 정답을 골라 주세요.`);
  }
  const rest = ans[""] ?? [];
  const rubricLines = ans.rubric ?? rest.filter((l) => /\d+\s*점/.test(l));
  const explainLines = ans.explain ?? rest.filter((l) => !rubricLines.includes(l));
  const shortAnswers =
    type === "short" ? join(ans.answer ?? []).replace(/^[①-⑥]\s*/, "") : "";
  /* 선택형의 「정답 ②」 줄은 모범답안 맨 앞에 남긴다 — 원안지의 모범답안이 그렇게 시작한다 */
  const explain = join(
    type === "choice" && ans.answer && !ans.explain ? [...ans.answer, ...explainLines] : explainLines,
  );

  /* ⑩ 인정 · 불인정 예 */
  const ex = subParts(f.examples ?? [], { reject: /^불인정(\s*예)?/, accept: /^인정(\s*예)?/ });
  const acceptExamples = join([...(ex[""] ?? []), ...(ex.accept ?? [])]);
  const rejectExamples = join(ex.reject);

  /* ⑪ 재능 평가 관점 */
  const per = subParts(f.perspective ?? [], {
    hier: /^(인지\s*처리\s*위계(\s*구체)?)/,
    ability: /^(인지\s*능력(\s*관련\s*수준)?|관련\s*수준)/,
  });
  const perspectiveHierarchy = join([...(per[""] ?? []), ...(per.hier ?? [])]);
  const perspectiveAbility = join(per.ability);

  /* ⑫ 오답 설계 의도 — 객관식은 보기마다 */
  const wrongLines = f.wrong ?? [];
  const distractorIntent: string[] = [];
  let wrongIntent = "";
  if (type === "choice" && wrongLines.some((l) => /^[①-⑥]/.test(l))) {
    let cur = -1;
    for (const l of wrongLines) {
      const m = /^([①-⑥])\s*/.exec(l);
      if (m) {
        cur = "①②③④⑤⑥".indexOf(m[1]);
        distractorIntent[cur] = l.slice(m[0].length).replace(/^[:：\-–—]\s*/, "").trim();
      } else if (cur >= 0 && l.trim()) {
        distractorIntent[cur] = `${distractorIntent[cur]} ${l.trim()}`.trim();
      }
    }
    for (let i = 0; i < distractorIntent.length; i++) distractorIntent[i] = distractorIntent[i] ?? "";
  } else {
    wrongIntent = join(wrongLines);
  }

  /* ⑧ 그림 · 삽화 사양 */
  const figText = join(f.figure);
  const figure = picked<"none" | "has">(figText, [
    ["none", ["그림 없음", "없음"]],
    ["has", ["그림 있음", "있음"]],
  ]);

  const choices = split?.choices ?? [];
  const question: Partial<Question> = {
    id: `q${n + 1}`,
    type,
    stem: before,
    stemMode: "text",
    stemImages: [],
    choices: type === "choice" ? choices : [],
    answer: answer ?? 0,
    distractorIntent: type === "choice" ? choices.map((_, i) => distractorIntent[i] ?? "") : [],
    shortAnswers,
    rubric: join(rubricLines),
    explain,
    acceptExamples,
    rejectExamples,
    perspectiveHierarchy,
    perspectiveAbility,
    wrongIntent,
    tagAIntent: join(tagA.intent),
    ncicChecked: markOn(/NCIC/i),
    code2022Checked: markOn(/2022/),
    figure: figure ?? "none",
    figureChecks: [],
    trait: join(f.trait),
    standardCode,
    standardText,
    tagADetail: join(tagA.detail),
    talent,
    talentText: talentText || undefined,
    subskill: subskill || subskillsOf(talent)[0].code,
    level: lv,
    b,
    points,
  };
  if (figure === "has") warn(`${tag}: ⑧ 그림 있음 — 그림 파일과 아래 확인 칸은 문항 상세에서 붙여 주세요.`);
  return { question, passage, has: { tagA: !!standardCode, tagB: !!tagBText.trim() } };
}

/* ── ② 대상 · 교과 · 단원 ── */
function placeOf(text: string) {
  const subject = (/(국어|수학|과학)/.exec(text)?.[1] ?? "") as ItemDraft["subject"] | "";
  const gradeNo = Number(/([1-6])\s*학년/.exec(text)?.[1] ?? 0);
  const term = Number(/([12])\s*학기/.exec(text)?.[1] ?? 0);
  /* 단원 — 학교급 · 학년 · 학기 · 교과 이름과 가름 표시를 걷은 나머지 */
  let unit = text
    .replace(/초등(학교)?|중(학교)?|고등(학교)?/g, " ")
    .replace(/[1-6]\s*학년(군)?|[12]\s*학기|국어|수학|과학|대상|교과|단원\s*[:：]/g, " ")
    .replace(/[/|·・,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const no = /^(\d{1,2})\s*(?:[.)]|단원)\s*/.exec(unit);
  if (no) unit = unit.slice(no[0].length).trim();
  unit = unit.replace(/^[「『"']|[」』"']$/g, "").trim();
  const hit =
    subject && unit
      ? textbookUnits.find(
          (u) =>
            u.subject === subject &&
            u.title === unit &&
            (!gradeNo || u.grade === gradeNo) &&
            (!term || u.term === term),
        )
      : undefined;
  return {
    subject: subject || undefined,
    gradeNo: (hit?.grade ?? gradeNo) || undefined,
    unit,
    unitNo: hit ? unitNoOf(hit) : no ? no[1].padStart(2, "0") : "",
    unitTerm: hit ? termOf(hit) : "",
  };
}

/* ───────────────────────── 들머리 ───────────────────────── */

export async function readWonan(file: File): Promise<WonanResult> {
  return readWonanHtml(await importDocument(file), file.name);
}

/**
 * 문서를 HTML로 편 뒤의 일 — 칸을 찾아 문항으로 세운다. 파일을 여는 일(importDocument)과 갈라 둔 것은
 * 디자인 보기(/design5)가 원안지 한 장을 HTML로 들고 와 같은 길로 읽게 하려는 것이다.
 */
export function readWonanHtml(
  doc: { html: string; warnings?: string[]; skippedImages?: number },
  fileName: string,
): WonanResult {
  const file = { name: fileName };
  const skipped = doc.skippedImages ?? 0;
  const { lines, images } = linesOf(doc.html);
  const raws = collect(lines);
  const warnings: string[] = [...(doc.warnings ?? [])];
  const drafts: WonanDraft[] = [];

  raws.forEach((raw, k) => {
    const name = raws.length > 1 ? `${file.name} · ${k + 1}번째 원안지` : file.name;
    const warn = (s: string) => warnings.push(`${name} — ${s}`);
    if (raw.questions.length === 0) {
      warn("③ ~ ⑬ 문항 칸을 찾지 못해 건너뛰었습니다.");
      return;
    }
    const single = raw.questions.length === 1;
    const built = raw.questions.map((q, n) => buildQuestion(q, n, single, warn));
    const place = placeOf(join(raw.shared.place));
    if (!place.subject) warn("② 대상·교과·단원에서 교과(국어 · 수학 · 과학)를 찾지 못해 국어로 두었습니다.");
    if (!place.gradeNo) warn("② 대상·교과·단원에서 학년을 찾지 못했습니다.");

    const lead = join(raw.shared.lead);
    const sharedPassage = join(raw.shared.passage);
    const passage = single ? built[0].passage : sharedPassage;
    /* ① 문항 ID는 옮기지 않는다 — 콘솔이 만든 날 · 학년 · 교과 · 형식 · 단계로 늘 다시 매긴다
       (itemStore withCodes). ①은 원안지가 몇 장 이어 붙었는지를 가르는 데만 쓴다 */

    /* 세트의 뒤 문항이 ④ · ⑤를 비워 두었으면 앞 문항의 것을 물려받는다 — 문항 상세에서 세트에
       문항을 더할 때와 같다(itemStore blankQuestion). 같은 자료를 놓고 묻는 것이라 대개 같다 */
    for (let i = 1; i < built.length; i++) {
      const prev = built[i - 1].question;
      const cur = built[i];
      if (!cur.has.tagA) {
        cur.question.standardCode = prev.standardCode;
        cur.question.standardText = prev.standardText;
        cur.has.tagA = !!prev.standardCode;
      }
      if (!cur.has.tagB) {
        cur.question.talent = prev.talent;
        cur.question.talentText = prev.talentText;
        cur.question.subskill = prev.subskill;
        cur.has.tagB = built[i - 1].has.tagB;
      }
    }
    const questions = built.map((b) => b.question);
    const first = questions[0];
    drafts.push({
      subject: (place.subject || "국어") as ItemDraft["subject"],
      ...(place.gradeNo
        ? { gradeNo: place.gradeNo as ItemDraft["gradeNo"], band: bandOfGrade(place.gradeNo as ItemDraft["gradeNo"]) }
        : {}),
      unit: place.unit,
      unitNo: place.unitNo,
      unitTerm: place.unitTerm,
      form: single ? "single" : "set",
      ...(lead ? { lead } : {}),
      passage,
      passageMode: "text",
      passageImages: [],
      questions: questions as Question[],
      standardCode: first.standardCode,
      standardText: first.standardText,
      tagADetail: first.tagADetail,
      talent: first.talent,
      subskill: first.subskill,
      level: first.level,
      ...(first.b !== null && first.b !== undefined ? { b: first.b } : {}),
    });
  });

  if (images > 0 || skipped > 0) {
    warnings.push(
      `${file.name} — 그림 ${images + skipped}장은 옮기지 않았습니다. 문항 상세에서 붙여 주세요.`,
    );
  }
  if (drafts.length === 0 && raws.length === 0) {
    throw new Error(
      `${file.name}에서 원안지 칸(① 문항 ID · ③ 인지단계 · ⑦ 문항 …)을 찾지 못했습니다. 원안지 양식으로 쓴 파일인지 확인해 주세요.`,
    );
  }
  return { drafts, warnings };
}
