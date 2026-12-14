"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { designLinks } from "@/lib/designScreens";
import { PageHead } from "@/components/admin2/ui";
import ConsoleFrame, { ConsoleDialog } from "../ConsoleFrame";
import ReportSection, { PaperPage } from "./ReportSection";
import SectionForm, { Check } from "./SectionForm";
import { COL, INNER_H, PAPER, drawn, kindOf, kinds, pack, whens, widthOf, type Page, type Placed, type Pos, type Tpl } from "./reportLayout";
import { editions, secOf, templates, tplOf, type Edition } from "./reportSections";

/**
 * 조립 규칙 → 리포트 배치 (실제 주소 /admin2/reports/rules) — 디자인 16(2026-12-12 요청).
 *
 *   위      정밀본 · 요약본 — 따로 조합하고 따로 되돌린다. 쪽과 섹션은 서로 가져다 쓸 수 있고, 가져온 뒤에는 이어지지 않는다
 *   왼쪽    쪽 목록 — 작은 그림을 눌러 옮겨 간다 · 더하기 · 복제 · 차례 · 빼기
 *   가운데  A4 한 장 — 섹션을 끌어 옮기고, 선을 끌어 너비와 높이를 바꾼다
 *   오른쪽  해석 템플릿(누르거나 끌어다 놓는다) · 고른 섹션 · 쪽
 *
 * 너비는 12칸에 맞고, 세로 자리는 차례대로 채운다(./reportLayout.ts의 pack). 그래서 겹치지 않는다.
 * 여기서 고친 글꼴 · 크기 · 값은 **그 자리에만** 걸린다. 모든 쪽을 바꾸려면 해석 템플릿에서 고친다.
 *
 * 예전의 「수준 계산 기준」은 여기 두지 않는다 — 해석 기준은 AI 리포트 프롬프트의 첨부 파일로 주고,
 * 점수를 수준으로 바꾸는 셈은 프로그램이 해서 결과만 넘긴다.
 *
 * 상태
 *   ""        정밀본 5쪽 · 결과 요약
 *   section   육각형 그래프를 고른 모습
 *   drag      템플릿을 끌어다 놓는 중
 *   over      쪽을 넘친 모습
 *   cover     표지
 *   brief     요약본
 *   bring     요약본에서 정밀본의 쪽을 고르는 창
 */

const to = designLinks("report-builder");
const templatesTo = designLinks("section-templates");
const AT = "/admin2/reports/rules";

type Doc = { past: Page[][]; now: Page[]; future: Page[][]; saved: Page[]; tag: string };
type Drag = { name: string; cx: number; cy: number; uid: string; items: Placed[] | null; overPage: string | null };
type PanelTab = "templates" | "section" | "page";

let made = 0;
const newUid = () => `n${++made}`;
const placedOf = (tpl: Tpl, uid: string): Placed => ({ uid, tpl: tpl.id, x: 0, w: tpl.w, h: tpl.h });

/** 다른 본에 넣을 때 — 자리 이름을 새로 지어 원래 것과 이어지지 않게 한다 */
const copyPage = (p: Page): Page => ({ ...p, id: newUid(), items: p.items.map((it) => ({ ...it, uid: newUid() })) });

const open = (e: Edition): Doc => ({ past: [], now: e.pages, future: [], saved: e.pages, tag: "" });

/** 끌고 있는 자리에 가장 가까운 차례를 찾는다 */
function slotIn(rest: Placed[], item: Placed, px: number, py: number, heightOf: (p: Placed) => number) {
  const x = Math.max(0, Math.min(12 - item.w, Math.round(px / COL)));
  const it: Placed = { ...item, x, br: false };
  let best: { d: number; items: Placed[] } | null = null;
  for (let i = 0; i <= rest.length; i++) {
    const items = [...rest.slice(0, i), it, ...rest.slice(i)];
    const d = Math.abs(pack(items, heightOf).pos[it.uid].y - py);
    if (!best || d <= best.d) best = { d, items };
  }
  return best!.items;
}

function firstDocs(state: string): Record<string, Doc> {
  const docs = Object.fromEntries(editions.map((e) => [e.id, open(e)]));
  if (state === "over") {
    const extra: Placed[] = [
      { ...placedOf(tplOf("t-heat"), "over-1"), x: 0, w: 12, br: true },
      { ...placedOf(tplOf("t-bars"), "over-2"), x: 0, w: 12, br: true },
    ];
    const full = editions[0].pages;
    docs.full = {
      ...docs.full,
      past: [full],
      now: full.map((p) => (p.id === "p5" ? { ...p, items: [...p.items, ...extra] } : p)),
    };
  }
  return docs;
}

export default function ReportBuilder({ state }: { state: string }) {
  const [ed, setEd] = useState<Edition["id"]>(state === "brief" || state === "bring" ? "brief" : "full");
  const other = editions.find((e) => e.id !== ed)!;
  const edName = editions.find((e) => e.id === ed)!.name;
  const [docs, setDocs] = useState(() => firstDocs(state));
  const doc = docs[ed];
  const pages = doc.now;
  /* 본마다 보던 쪽을 기억한다 */
  const [curs, setCurs] = useState<Record<Edition["id"], string>>({ full: state === "cover" ? "p1" : "p5", brief: "q1" });
  const cur = curs[ed];
  const setCur = (id: string) => setCurs((all) => ({ ...all, [ed]: id }));
  const [bring, setBring] = useState(state === "bring");
  const [sent, setSent] = useState<{ ed: Edition["id"]; page: string; text: string } | null>(null);
  const at = Math.max(0, pages.findIndex((p) => p.id === cur));
  const page = pages[at];
  const [sel, setSel] = useState<string | null>(state === "section" ? "p5-1" : null);
  const [tab, setTab] = useState<PanelTab>(state === "section" ? "section" : "templates");
  const [grid, setGrid] = useState(false);
  const [mark, setMark] = useState(true);
  const [zoomPick, setZoomPick] = useState<"fit" | number>("fit");
  const [fit, setFit] = useState(0.7);
  const zoom = zoomPick === "fit" ? fit : zoomPick;
  const [drag, setDrag] = useState<Drag | null>(() => {
    if (state !== "drag") return null;
    const items = editions[0].pages[4].items;
    return {
      name: "교과별 10점 환산 세로 막대",
      cx: 0,
      cy: 0,
      uid: "drag",
      overPage: null,
      items: [...items.slice(0, 4), { ...placedOf(tplOf("a-vbar"), "drag"), x: 0 }, ...items.slice(4)],
    };
  });
  const [end, setEnd] = useState(0);

  const paper = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const heights = useRef<Record<string, number>>({});
  const heightOf = useCallback((p: Placed) => heights.current[p.uid] ?? p.h ?? 60, []);
  const onLayout = useCallback((h: Record<string, number>, bottom: number) => {
    heights.current = h;
    setEnd(bottom);
  }, []);

  /* 쪽 목록에서 지금 쪽이 보이게 굴린다 — 화면 전체는 움직이지 않는다 */
  const thumbs = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const box = thumbs.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el) return;
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.top < b.top || a.bottom > b.bottom) box.scrollBy({ top: a.top - b.top - (b.height - a.height) / 2 });
  }, [cur, ed]);

  /* 가운데 너비에 종이를 맞춘다 */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const read = () => setFit(Math.max(0.3, Math.min(1, (el.clientWidth - 40) / PAPER.w)));
    read();
    const ob = new ResizeObserver(read);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);

  /* ───────── 고치기 · 되돌리기 ───────── */

  /** tag가 같은 고침이 이어지면 한 번으로 친다 — 글자를 칠 때마다 되돌리기가 쌓이지 않게 */
  const commit = useCallback(
    (fn: (pages: Page[]) => Page[], tag = "", id: Edition["id"] = ed) => {
      setSent(null);
      setDocs((all) => {
        const d = all[id];
        const now = fn(d.now);
        if (now === d.now) return all;
        const join = tag !== "" && tag === d.tag;
        return { ...all, [id]: { ...d, now, past: join ? d.past : [...d.past.slice(-49), d.now], future: [], tag } };
      });
    },
    [ed],
  );
  const editPage = useCallback(
    (id: string, change: Partial<Page> | ((p: Page) => Partial<Page>), tag = "") =>
      commit((ps) => ps.map((p) => (p.id === id ? { ...p, ...(typeof change === "function" ? change(p) : change) } : p)), tag),
    [commit],
  );
  const editItem = useCallback(
    (uid: string, change: Partial<Placed>, tag = "") =>
      editPage(page.id, (p) => ({ items: p.items.map((it) => (it.uid === uid ? { ...it, ...change } : it)) }), tag),
    [editPage, page.id],
  );
  const step = useCallback(
    (back: boolean) =>
      setDocs((all) => {
        const d = all[ed];
        const from = back ? d.past : d.future;
        if (from.length === 0) return all;
        const now = back ? from[from.length - 1] : from[0];
        return {
          ...all,
          [ed]: back
            ? { ...d, now, past: from.slice(0, -1), future: [d.now, ...d.future], tag: "" }
            : { ...d, now, past: [...d.past, d.now], future: from.slice(1), tag: "" },
        };
      }),
    [ed],
  );
  const pick = (uid: string | null) => {
    setSel(uid);
    if (uid) setTab("section");
    else setTab((t) => (t === "section" ? "templates" : t));
  };
  const remove = useCallback(
    (uid: string) => {
      editPage(page.id, (p) => ({ items: p.items.filter((it) => it.uid !== uid) }));
      setSel(null);
      setTab("templates");
    },
    [editPage, page.id],
  );
  const go = (id: string) => {
    setCur(id);
    setSel(null);
    setTab((t) => (t === "section" ? "templates" : t));
    stage.current?.scrollTo({ top: 0 });
  };

  const show = (id: Edition["id"], pageId?: string) => {
    setEd(id);
    if (pageId) setCurs((all) => ({ ...all, [id]: pageId }));
    setSel(null);
    setSent(null);
    setTab((t) => (t === "section" ? "templates" : t));
    stage.current?.scrollTo({ top: 0 });
  };

  /** 눌러서 넣기 — 고른 섹션 뒤, 없으면 쪽의 맨 아래 */
  const addTemplate = (tpl: Tpl) => {
    const uid = newUid();
    editPage(page.id, (p) => {
      const i = p.items.findIndex((it) => it.uid === sel);
      const items = [...p.items];
      items.splice(i < 0 ? items.length : i + 1, 0, placedOf(tpl, uid));
      return { items };
    });
    pick(uid);
  };

  /* ───────── 끌기 ───────── */

  const startDrag = (e: React.PointerEvent, item: Placed, fresh: boolean, onClick: () => void) => {
    if (e.button !== 0) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const name = tplOf(item.tpl).name;
    const rest = page.items.filter((it) => it.uid !== item.uid);
    const box = e.currentTarget.getBoundingClientRect();
    /* 종이에 있는 것은 잡은 자리 그대로, 목록의 것은 왼쪽 위를 잡은 것으로 친다 */
    const gx = fresh ? 20 : (sx - box.left) / zoom;
    const gy = fresh ? 12 : (sy - box.top) / zoom;
    let moved = false;
    let last: Drag | null = null;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true;
      const r = paper.current?.getBoundingClientRect();
      const view = stage.current?.getBoundingClientRect();
      const inside =
        r && view && ev.clientX > view.left && ev.clientX < view.right && ev.clientY > view.top && ev.clientY < view.bottom;
      const thumb = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-page]")?.dataset.page ?? null;
      /* 위아래 끝에 대면 쪽을 굴린다 */
      if (inside && view) {
        if (ev.clientY < view.top + 36) stage.current?.scrollBy({ top: -14 });
        if (ev.clientY > view.bottom - 36) stage.current?.scrollBy({ top: 14 });
      }
      last = {
        name,
        cx: ev.clientX,
        cy: ev.clientY,
        uid: item.uid,
        overPage: thumb && thumb !== page.id ? thumb : null,
        items: inside
          ? slotIn(rest, item, (ev.clientX - r.left) / zoom - PAPER.left - gx, (ev.clientY - r.top) / zoom - PAPER.top - gy, heightOf)
          : null,
      };
      setDrag(last);
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", esc);
      setDrag(null);
    };
    const cancel = () => stop();
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && stop();
    const up = () => {
      stop();
      if (!moved) return onClick();
      const drop = last;
      if (!drop) return;
      if (drop.overPage) {
        const target = drop.overPage;
        commit((ps) =>
          ps.map((p) =>
            p.id === target
              ? { ...p, items: [...p.items, { ...item, br: false }] }
              : p.id === page.id
                ? { ...p, items: rest }
                : p,
          ),
        );
        setSel(null);
      } else if (drop.items) {
        const items = drop.items;
        editPage(page.id, { items });
        pick(item.uid);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", esc);
  };

  /** 선을 끌어 크기 바꾸기 — 너비는 12칸, 높이는 4px 단위 */
  const startResize = (e: React.PointerEvent, it: Placed, pos: Pos, edge: "l" | "r" | "b" | "rb") => {
    e.stopPropagation();
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const tag = `size-${it.uid}-${sx}-${sy}`;
    const move = (ev: PointerEvent) => {
      const dx = Math.round((ev.clientX - sx) / zoom / COL);
      const dy = (ev.clientY - sy) / zoom;
      const change: Partial<Placed> = {};
      if (edge === "r" || edge === "rb") change.w = Math.max(2, Math.min(12 - it.x, it.w + dx));
      if (edge === "l") {
        change.x = Math.max(0, Math.min(it.x + it.w - 2, it.x + dx));
        change.w = it.x + it.w - change.x;
      }
      if (edge === "b" || edge === "rb") change.h = Math.max(16, Math.round((pos.h + dy) / 4) * 4);
      editItem(it.uid, change, tag);
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };

  /* ───────── 키보드 ───────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const z = (e.ctrlKey || e.metaKey) && e.key.toLowerCase();
      if (z === "z" || z === "y") {
        e.preventDefault();
        return step(z === "z" && !e.shiftKey);
      }
      const it = page.items.find((x) => x.uid === sel);
      if (!it) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove(it.uid);
      } else if (e.key === "Escape") {
        setSel(null);
        setTab("templates");
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        editItem(it.uid, { x: Math.max(0, Math.min(12 - it.w, it.x + (e.key === "ArrowLeft" ? -1 : 1))) });
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const i = page.items.indexOf(it);
        const j = i + (e.key === "ArrowUp" ? -1 : 1);
        if (j < 0 || j >= page.items.length) return;
        const items = [...page.items];
        [items[i], items[j]] = [items[j], items[i]];
        editPage(page.id, { items });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, sel, step, remove, editItem, editPage]);

  /* ───────── 쪽 ───────── */

  const addPage = (from?: Page) => {
    const id = newUid();
    commit((ps) => {
      const i = ps.findIndex((p) => p.id === page.id);
      const next: Page = from
        ? { ...from, id, items: from.items.map((it) => ({ ...it, uid: newUid() })) }
        : { id, name: "새 쪽", mark: page.mark, head: true, foot: true, bg: "white", items: [] };
      return [...ps.slice(0, i + 1), next, ...ps.slice(i + 1)];
    });
    go(id);
  };
  /** 다른 본에서 고른 쪽을 지금 쪽 뒤에 넣는다 */
  const bringPages = (ids: string[]) => {
    const fresh = docs[other.id].now.filter((p) => ids.includes(p.id)).map(copyPage);
    commit((ps) => {
      const i = ps.findIndex((p) => p.id === page.id);
      return [...ps.slice(0, i + 1), ...fresh, ...ps.slice(i + 1)];
    });
    setBring(false);
    go(fresh[0].id);
  };
  /** 지금 쪽을 다른 본의 맨 뒤에 넣는다 */
  const sendPage = () => {
    const fresh = copyPage(page);
    commit((ps) => [...ps, fresh], "", other.id);
    setSent({ ed: other.id, page: fresh.id, text: `${other.name} ${docs[other.id].now.length + 1}쪽에 넣었습니다` });
  };
  /** 고른 섹션을 다른 본의 한 쪽에 넣는다 */
  const sendSection = (it: Placed, to: string) => {
    commit((ps) => ps.map((p) => (p.id === to ? { ...p, items: [...p.items, { ...it, uid: newUid(), br: false }] } : p)), "", other.id);
    setSent({ ed: other.id, page: to, text: `${other.name} ${docs[other.id].now.findIndex((p) => p.id === to) + 1}쪽에 넣었습니다` });
  };
  const removePage = () => {
    if (pages.length < 2) return;
    const next = pages[at + 1] ?? pages[at - 1];
    commit((ps) => ps.filter((p) => p.id !== page.id));
    go(next.id);
  };
  const movePage = (d: number) =>
    commit((ps) => {
      const j = at + d;
      if (j < 0 || j >= ps.length) return ps;
      const out = [...ps];
      [out[at], out[j]] = [out[j], out[at]];
      return out;
    });
  /** 넘친 섹션부터 새 쪽으로 */
  const spill = () => {
    const { pos } = pack(page.items, heightOf);
    const i = page.items.findIndex((it) => pos[it.uid].y + pos[it.uid].h > INNER_H);
    if (i < 0) return;
    const id = newUid();
    commit((ps) =>
      ps.flatMap((p) =>
        p.id === page.id
          ? [
              { ...p, items: p.items.slice(0, i) },
              { ...p, id, items: p.items.slice(i) },
            ]
          : [p],
      ),
    );
    go(id);
  };

  const shown = drag?.items ? { ...page, items: drag.items } : page;
  const picked = page.items.find((it) => it.uid === sel) ?? null;
  const changed = editions.filter((e) => docs[e.id].now !== docs[e.id].saved);
  /* 해석 템플릿 목록에 적는, 지금 쓰고 있는 본 */
  const uses = useMemo(
    () => editions.map((e) => ({ id: e.id, name: e.name, tpls: new Set(docs[e.id].now.flatMap((p) => p.items.map((it) => it.tpl))) })),
    [docs],
  );
  const over = end - INNER_H;

  return (
    <ConsoleFrame at={AT}>
      <PageHead
        title="조립 규칙"
        actions={
          <Link href={templatesTo()} className="a2-btn">
            해석 템플릿
          </Link>
        }
      />

      {/* 도구 줄 */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-(--a2-line) px-3 py-2">
        <span role="group" aria-label="리포트" className="mr-2 flex rounded-(--a2-radius) border border-(--a2-line-2)">
          {editions.map((e) => (
            <button
              key={e.id}
              type="button"
              aria-pressed={ed === e.id}
              onClick={() => show(e.id)}
              className={`cursor-pointer px-4 py-1.5 a2-t font-bold ${ed === e.id ? "bg-(--a2-accent) text-white" : "text-(--a2-ink-2) hover:bg-(--a2-hover)"}`}
            >
              {e.name} <span className="a2-mono a2-t-xs">{docs[e.id].now.length}쪽</span>
            </button>
          ))}
        </span>
        <button type="button" className="a2-btn" disabled={doc.past.length === 0} onClick={() => step(true)}>
          되돌리기
        </button>
        <button type="button" className="a2-btn" disabled={doc.future.length === 0} onClick={() => step(false)}>
          다시 하기
        </button>
        <span className="mx-1 flex items-center gap-3">
          <select
            className="a2-select !w-24"
            aria-label="화면 크기"
            value={String(zoomPick)}
            onChange={(e) => setZoomPick(e.target.value === "fit" ? "fit" : Number(e.target.value))}
          >
            <option value="fit">너비 맞춤</option>
            <option value="0.5">50%</option>
            <option value="0.75">75%</option>
            <option value="1">100%</option>
            <option value="1.5">150%</option>
          </select>
          <Check label="칸 보기" on={grid} onChange={setGrid} />
          <Check label="AI 글 표시" on={mark} onChange={setMark} />
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <span className="a2-t-xs text-(--a2-ink-3)" aria-live="polite">
            {sent ? sent.text : changed.length > 0 ? `저장하지 않은 변경 · ${changed.map((e) => e.name).join(", ")}` : ""}
          </span>
          {sent && (
            <button type="button" className="a2-btn a2-btn-sm" onClick={() => show(sent.ed, sent.page)}>
              보기
            </button>
          )}
          <Link href={to(ed === "brief" ? "preview/brief" : "preview")} className="a2-btn">
            전체 미리 보기
          </Link>
          <button
            type="button"
            className="a2-btn a2-btn-primary"
            disabled={changed.length === 0}
            onClick={() => {
              setDocs((all) => Object.fromEntries(Object.entries(all).map(([id, d]) => [id, { ...d, saved: d.now, tag: "" }])));
              setSent(null);
            }}
          >
            저장
          </button>
        </span>
      </div>

      <div className="grid h-[calc(var(--a2-screen)-6.5rem)] min-h-[34rem] grid-cols-[7.5rem_minmax(0,1fr)_20rem]">
        {/* ───────── 쪽 목록 ───────── */}
        <div className="flex min-h-0 flex-col border-r border-(--a2-line)">
          <ol ref={thumbs} className="min-h-0 flex-1 overflow-y-auto p-2">
            {pages.map((p, i) => (
              <li key={p.id} className="mb-2">
                <button
                  type="button"
                  data-page={p.id}
                  aria-current={p.id === page.id ? "page" : undefined}
                  aria-label={`${i + 1}쪽 ${p.name}`}
                  onClick={() => go(p.id)}
                  className="block w-full rounded-(--a2-radius) p-1 text-left"
                  style={{
                    background: drag?.overPage === p.id ? "var(--a2-accent-line)" : p.id === page.id ? "var(--a2-accent-soft)" : undefined,
                  }}
                >
                  <span
                    className="pointer-events-none block overflow-hidden border"
                    style={{
                      width: PAPER.w * 0.115 + 2,
                      borderColor: p.id === page.id ? "var(--a2-accent)" : "var(--a2-line-2)",
                    }}
                    aria-hidden
                  >
                    <PaperPage page={p} no={i + 1} total={pages.length} doc={edName} scale={0.115} />
                  </span>
                  <span className="mt-1 block truncate a2-t-xs text-(--a2-ink-2)">
                    <span className="a2-mono">{i + 1}</span> {p.name}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="grid gap-1 border-t border-(--a2-line) p-2">
            <button type="button" className="a2-btn a2-btn-sm w-full" onClick={() => addPage()}>
              ＋ 빈 쪽
            </button>
            <button type="button" className="a2-btn a2-btn-sm w-full !px-1" onClick={() => setBring(true)}>
              ＋ {other.name}에서
            </button>
          </div>
        </div>

        {/* ───────── 종이 ───────── */}
        <div className="relative flex min-h-0 min-w-0 flex-col bg-(--a2-bg)">
          {over > 0 && !drag && (
            <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2 a2-t-sm" style={{ background: "#fffbeb", borderColor: "#f3dfa8" }} role="status">
              <span className="mr-auto font-semibold" style={{ color: "var(--a2-warn)" }}>
                내용이 한 쪽을 넘었습니다
              </span>
              <button type="button" className="a2-btn a2-btn-sm" onClick={spill}>
                넘친 섹션을 새 쪽으로
              </button>
            </div>
          )}
          <div
            ref={stage}
            className="min-h-0 flex-1 overflow-auto p-5"
            onPointerDown={(e) => {
              if (!(e.target as HTMLElement).closest("[data-sec]")) pick(null);
            }}
          >
            <div className="mx-auto shadow-[var(--a2-shadow)]" style={{ width: PAPER.w * zoom }}>
              <PaperPage
                key={page.id}
                page={shown}
                no={at + 1}
                total={pages.length}
                doc={edName}
                scale={zoom}
                paperRef={paper}
                grid={grid || !!drag?.items}
                onLayout={onLayout}
                under={
                  over > 0 ? (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed"
                      style={{ top: PAPER.top + INNER_H, borderColor: "var(--a2-danger)" }}
                    />
                  ) : null
                }
                wrap={(it, pos, body) => (
                  <Frame
                    key={it.uid}
                    it={it}
                    pos={pos}
                    zoom={zoom}
                    on={sel === it.uid && !drag}
                    ghost={drag?.uid === it.uid}
                    ai={mark && secOf(it).mode === "AI"}
                    onDown={(e) => startDrag(e, it, false, () => pick(it.uid))}
                    onPick={() => pick(it.uid)}
                    onResize={(e, edge) => startResize(e, it, pos, edge)}
                    onRemove={() => remove(it.uid)}
                  >
                    {body}
                  </Frame>
                )}
              />
            </div>
            {page.items.length === 0 && !drag && (
              <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center a2-t text-(--a2-ink-3)">
                오른쪽 해석 템플릿을 끌어다 놓거나 누르세요
              </p>
            )}
          </div>
        </div>

        {/* ───────── 오른쪽 ───────── */}
        <div className="flex min-h-0 flex-col border-l border-(--a2-line)">
          <div role="group" aria-label="오른쪽 판" className="a2-tabs shrink-0 border-b border-(--a2-line)">
            {(
              [
                ["templates", "해석 템플릿"],
                ["section", "고른 섹션"],
                ["page", "쪽"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="a2-tab disabled:cursor-not-allowed disabled:opacity-40"
                aria-pressed={tab === id}
                disabled={id === "section" && !picked}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === "templates" && (
            <TemplateList
              uses={uses}
              onDown={(e, tpl) => startDrag(e, placedOf(tpl, newUid()), true, () => addTemplate(tpl))}
              onAdd={addTemplate}
            />
          )}
          {tab === "section" && picked && (
            <SectionPanel
              key={picked.uid}
              it={picked}
              pages={pages}
              here={page.id}
              other={{ name: other.name, pages: docs[other.id].now }}
              onShare={(id) => sendSection(picked, id)}
              onItem={(change, tag) => editItem(picked.uid, change, tag)}
              onRemove={() => remove(picked.uid)}
              onCopy={() => {
                const uid = newUid();
                editPage(page.id, (p) => {
                  const i = p.items.findIndex((x) => x.uid === picked.uid);
                  return { items: [...p.items.slice(0, i + 1), { ...picked, uid }, ...p.items.slice(i + 1)] };
                });
                pick(uid);
              }}
              onSend={(id) => {
                commit((ps) =>
                  ps.map((p) =>
                    p.id === page.id
                      ? { ...p, items: p.items.filter((x) => x.uid !== picked.uid) }
                      : p.id === id
                        ? { ...p, items: [...p.items, { ...picked, br: false }] }
                        : p,
                  ),
                );
                setCur(id);
                stage.current?.scrollTo({ top: 0 });
              }}
            />
          )}
          {tab === "page" && (
            <PagePanel
              page={page}
              first={at === 0}
              last={at === pages.length - 1}
              only={pages.length < 2}
              onChange={(change, tag) => editPage(page.id, change, tag)}
              onMove={movePage}
              onCopy={() => addPage(page)}
              other={other.name}
              onShare={sendPage}
              onRemove={removePage}
            />
          )}
        </div>
      </div>

      {bring && <BringDialog from={other.name} to={edName} pages={docs[other.id].now} onClose={() => setBring(false)} onPick={bringPages} />}

      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 rounded-(--a2-radius) bg-(--a2-accent) px-2.5 py-1.5 a2-t-sm font-bold text-white shadow-[var(--a2-shadow)]"
          style={state === "drag" && drag.cx === 0 ? { left: "46%", top: "62%" } : { left: drag.cx + 12, top: drag.cy + 10 }}
        >
          {drag.name}
        </div>
      )}
    </ConsoleFrame>
  );
}

/* ───────── 다른 본에서 쪽 가져오기 ───────── */

function BringDialog({
  from,
  to,
  pages,
  onClose,
  onPick,
}: {
  from: string;
  to: string;
  pages: Page[];
  onClose: () => void;
  onPick: (ids: string[]) => void;
}) {
  const [on, setOn] = useState<string[]>([]);
  return (
    <ConsoleDialog
      title={`${from}에서 쪽 가져오기`}
      width="max-w-[56rem]"
      actions={
        <>
          <button type="button" className="a2-btn" onClick={onClose}>
            취소
          </button>
          <button type="button" className="a2-btn a2-btn-primary" disabled={on.length === 0} onClick={() => onPick(on)}>
            {on.length > 0 ? `${on.length}쪽 ` : ""}가져오기
          </button>
        </>
      }
    >
      <p>
        지금 보는 쪽 뒤에 들어갑니다. 가져온 쪽을 {to}에서 고쳐도 {from}은 바뀌지 않습니다.
      </p>
      <div className="mt-3 grid max-h-[60vh] grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 overflow-y-auto pr-1">
        {pages.map((p, i) => {
          const picked = on.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={picked}
              onClick={() => setOn((all) => (picked ? all.filter((x) => x !== p.id) : [...all, p.id]))}
              className="rounded-(--a2-radius) border p-2 text-left hover:bg-(--a2-hover)"
              style={picked ? { borderColor: "var(--a2-accent)", background: "var(--a2-accent-soft)" } : { borderColor: "var(--a2-line)" }}
            >
              <span className="pointer-events-none mx-auto block overflow-hidden border border-(--a2-line-2)" style={{ width: PAPER.w * 0.14 + 2 }} aria-hidden>
                <PaperPage page={p} no={i + 1} total={pages.length} doc={from} scale={0.14} />
              </span>
              <span className="mt-1 block truncate a2-t-xs text-(--a2-ink-2)">
                <span className="a2-mono">{i + 1}</span> {p.name}
              </span>
            </button>
          );
        })}
      </div>
    </ConsoleDialog>
  );
}

/* ───────── 종이 위 섹션 둘레 — 고르기 · 끌기 · 크기 ───────── */

function Frame({
  it,
  pos,
  zoom,
  on,
  ghost,
  ai,
  onDown,
  onPick,
  onResize,
  onRemove,
  children,
}: {
  it: Placed;
  pos: Pos;
  zoom: number;
  on: boolean;
  ghost: boolean;
  /** AI가 쓰는 섹션이라고 표시한다 */
  ai: boolean;
  onDown: (e: React.PointerEvent) => void;
  onPick: () => void;
  onResize: (e: React.PointerEvent, edge: "l" | "r" | "b" | "rb") => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const name = tplOf(it.tpl).name;
  /* 손잡이는 종이를 줄여도 같은 크기로 보인다 */
  const k = 1 / zoom;
  const grip = (edge: "l" | "r" | "b" | "rb") => {
    const c = 10 * k;
    const at: React.CSSProperties =
      edge === "l"
        ? { left: -c / 2 - 4, top: "50%", marginTop: -14 * k, width: c, height: 28 * k, cursor: "ew-resize" }
        : edge === "r"
          ? { right: -c / 2 - 4, top: "50%", marginTop: -14 * k, width: c, height: 28 * k, cursor: "ew-resize" }
          : edge === "b"
            ? { bottom: -c / 2 - 4, left: "50%", marginLeft: -14 * k, width: 28 * k, height: c, cursor: "ns-resize" }
            : { right: -c / 2 - 4, bottom: -c / 2 - 4, width: 12 * k, height: 12 * k, cursor: "nwse-resize" };
    return (
      <span
        key={edge}
        data-grip={edge}
        onPointerDown={(e) => onResize(e, edge)}
        className="absolute z-20 touch-none border-(--a2-accent) bg-white"
        style={{ ...at, borderWidth: 1.5 * k, borderStyle: "solid", borderRadius: 3 * k }}
      />
    );
  };
  return (
    <div
      data-sec={it.uid}
      role="button"
      tabIndex={0}
      aria-label={name}
      aria-pressed={on}
      onPointerDown={onDown}
      onKeyDown={(e) => e.key === "Enter" && onPick()}
      className={`group absolute cursor-grab touch-none select-none ${on ? "z-10" : ""}`}
      style={{ left: pos.x, top: pos.y, width: pos.w }}
    >
      <div style={{ opacity: ghost ? 0.55 : 1 }}>{children}</div>
      {ai && (
        <span
          className="pointer-events-none absolute z-10 rounded-(--a2-radius) border border-(--a2-accent-line) bg-(--a2-accent-soft) font-bold text-(--a2-accent-2)"
          style={{ right: 0, top: -4 * k, padding: `0 ${5 * k}px`, fontSize: 10 * k, lineHeight: 1.6 }}
        >
          AI
        </span>
      )}
      <span
        aria-hidden
        className={`pointer-events-none absolute ${on || ghost ? "" : "opacity-0 group-hover:opacity-60"}`}
        style={{
          inset: -4,
          border: `${(ghost ? 2 : 1.5) * k}px ${ghost ? "dashed" : "solid"} var(--a2-accent)`,
          background: ghost ? "rgb(37 99 235 / 8%)" : undefined,
        }}
      />
      {on && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute z-20 whitespace-nowrap bg-(--a2-accent) font-bold text-white"
            style={{ left: -4, bottom: "100%", marginBottom: 4, padding: `${2 * k}px ${6 * k}px`, fontSize: 11 * k, lineHeight: 1.4 }}
          >
            {name} · {it.w}칸
          </span>
          {(["l", "r", "b", "rb"] as const).map(grip)}
          {/* 누르는 동안 끌기가 시작되지 않게 막는다 */}
          <button
            type="button"
            aria-label={`${name} 삭제`}
            title="삭제"
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onClick={onRemove}
            className="absolute z-30 grid cursor-pointer place-items-center rounded-full border-white bg-(--a2-danger) text-white hover:brightness-90"
            style={{ right: -15 * k, top: -15 * k, width: 24 * k, height: 24 * k, borderWidth: 2 * k, borderStyle: "solid" }}
          >
            <svg viewBox="0 0 10 10" width={9 * k} height={9 * k} aria-hidden>
              <path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}

/* ───────── 오른쪽 · 해석 템플릿 ───────── */

/** 섹션을 작게 줄여 보인다 */
export function Mini({ tpl, width, height }: { tpl: Tpl; width: number; height: number }) {
  const w = widthOf(tpl.w);
  const k = (width - 10) / w;
  const navy = tpl.part === "표지";
  return (
    <span
      aria-hidden
      className="pointer-events-none relative block shrink-0 overflow-hidden border border-(--a2-line)"
      style={{ width, height, background: navy ? "#1f3864" : "#fff", color: navy ? "#fff" : "#1b1b1b" }}
    >
      <span className="absolute block text-left" style={{ left: 5, top: 5, width: w, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        {tpl.kind === "space" ? (
          <span className="block border border-dashed border-(--a2-line-2)" style={{ height: (height - 12) / k }} />
        ) : (
          <ReportSection sec={tpl} height={tpl.h} dark={navy} />
        )}
      </span>
    </span>
  );
}

const parts = [...new Set(templates.map((t) => t.part))];

type Uses = { id: string; name: string; tpls: Set<string> }[];

function TemplateList({
  uses,
  onDown,
  onAdd,
}: {
  uses: Uses;
  onDown: (e: React.PointerEvent, tpl: Tpl) => void;
  onAdd: (tpl: Tpl) => void;
}) {
  const [use, setUse] = useState("");
  const [q, setQ] = useState("");
  const [part, setPart] = useState("");
  const [kind, setKind] = useState("");
  const list = useMemo(() => {
    const key = q.trim().toLowerCase();
    return templates.filter(
      (t) =>
        (!part || t.part === part) &&
        (!kind || t.kind === kind) &&
        (!use || (use === "none" ? !uses.some((u) => u.tpls.has(t.id)) : uses.some((u) => u.id === use && u.tpls.has(t.id)))) &&
        (!key || `${t.name} ${t.title} ${kindOf(t.kind).label}`.toLowerCase().includes(key)),
    );
  }, [q, part, kind, use, uses]);
  return (
    <>
      <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-(--a2-line) p-2">
        <input className="a2-input col-span-2" placeholder="이름 · 제목 찾기" aria-label="템플릿 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="a2-select" aria-label="부분" value={part} onChange={(e) => setPart(e.target.value)}>
          <option value="">모든 부분</option>
          {parts.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select className="a2-select" aria-label="종류" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">모든 종류</option>
          {kinds.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
        <select className="a2-select col-span-2" aria-label="쓰는 곳" value={use} onChange={(e) => setUse(e.target.value)}>
          <option value="">정밀본 · 요약본 모두</option>
          {uses.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}에 있는 것
            </option>
          ))}
          <option value="none">아직 안 쓴 것</option>
        </select>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {parts.map((p) => {
          const rows = list.filter((t) => t.part === p);
          if (rows.length === 0) return null;
          return (
            <section key={p}>
              <h3 className="sticky top-0 z-10 border-b border-(--a2-line) bg-(--a2-raised) px-3 py-1.5 a2-t-xs font-bold text-(--a2-ink-3)">
                {p} <span className="a2-mono">{rows.length}</span>
              </h3>
              <ul>
                {rows.map((t) => (
                  <li key={t.id} className="border-b border-(--a2-line) [contain-intrinsic-size:auto_73px] [content-visibility:auto]">
                    <button
                      type="button"
                      onPointerDown={(e) => onDown(e, t)}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter" && e.key !== " ") return;
                        e.preventDefault();
                        onAdd(t);
                      }}
                      className="flex w-full cursor-grab touch-none select-none items-center gap-2.5 px-3 py-2 text-left hover:bg-(--a2-hover)"
                    >
                      <Mini tpl={t} width={88} height={56} />
                      <span className="min-w-0">
                        <span className="block a2-t-sm font-semibold text-(--a2-ink)">{t.name}</span>
                        <span className="block a2-t-xs text-(--a2-ink-3)">
                          {kindOf(t.kind).label}
                          {t.mode === "AI" && " · AI 생성"}
                        </span>
                        <span className="mt-0.5 flex gap-1">
                          {uses
                            .filter((u) => u.tpls.has(t.id))
                            .map((u) => (
                              <span key={u.id} className="a2-tag">
                                {u.name}
                              </span>
                            ))}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {list.length === 0 && <p className="p-6 text-center a2-t-sm text-(--a2-ink-3)">찾는 템플릿이 없습니다</p>}
      </div>
    </>
  );
}

/* ───────── 오른쪽 · 고른 섹션 ───────── */

const row = "grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-2";

function SectionPanel({
  it,
  pages,
  here,
  other,
  onShare,
  onItem,
  onRemove,
  onCopy,
  onSend,
}: {
  it: Placed;
  pages: Page[];
  here: string;
  other: { name: string; pages: Page[] };
  onShare: (page: string) => void;
  onItem: (change: Partial<Placed>, tag?: string) => void;
  onRemove: () => void;
  onCopy: () => void;
  onSend: (page: string) => void;
}) {
  const tpl = tplOf(it.tpl);
  const changed = it.over && Object.keys(it.over).length > 0;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="grid gap-2 border-b border-(--a2-line) bg-(--a2-raised) px-3 py-3">
        <div>
          <p className="a2-t font-bold">{tpl.name}</p>
          <p className="a2-t-xs text-(--a2-ink-3)">{kindOf(tpl.kind).label}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="a2-btn a2-btn-sm" onClick={onCopy}>
            복제
          </button>
          <button type="button" className="a2-btn a2-btn-sm" onClick={onRemove}>
            삭제
          </button>
          <Link href={templatesTo(tpl.id)} className="a2-btn a2-btn-sm">
            템플릿 고치기
          </Link>
          {changed && (
            <button type="button" className="a2-btn a2-btn-sm" onClick={() => onItem({ over: undefined })}>
              템플릿 값으로
            </button>
          )}
        </div>
      </div>

      <section className="grid gap-2 border-b border-(--a2-line) px-3 py-3">
        <h3 className="a2-t-sm font-bold text-(--a2-ink)">크기와 자리</h3>
        <div className={row}>
          <span className="a2-label">너비</span>
          <span className="flex flex-wrap items-center gap-1">
            {[
              [4, "⅓"],
              [6, "½"],
              [8, "⅔"],
              [12, "전체"],
            ].map(([w, label]) => (
              <button
                key={w}
                type="button"
                aria-pressed={it.w === w}
                className={`a2-btn a2-btn-sm ${it.w === w ? "!border-(--a2-accent) !bg-(--a2-accent-soft) !text-(--a2-accent-2)" : ""}`}
                onClick={() => onItem({ w: Number(w), x: Math.min(it.x, 12 - Number(w)) })}
              >
                {label}
              </button>
            ))}
          </span>
        </div>
        <div className={row}>
          <span className="a2-label">높이</span>
          <span className="flex flex-wrap items-center gap-1.5">
            {!drawn.includes(tpl.kind) && (
              <Check label="내용에 맞춤" on={it.h == null} onChange={(on) => onItem({ h: on ? undefined : 160 })} />
            )}
            {it.h != null && (
              <>
                <input
                  type="number"
                  step={4}
                  min={16}
                  aria-label="높이"
                  className="a2-input a2-mono !w-20"
                  value={it.h}
                  onChange={(e) => onItem({ h: Math.max(16, Number(e.target.value)) }, `h-${it.uid}`)}
                />
                <span className="a2-t-xs text-(--a2-ink-3)">px</span>
              </>
            )}
          </span>
        </div>
        <div className={row}>
          <span className="a2-label">자리</span>
          <Check label="새 줄에서 시작" on={!!it.br} onChange={(br) => onItem({ br })} />
        </div>
        <div className={row}>
          <span className="a2-label">넣는 때</span>
          <select className="a2-select" aria-label="넣는 때" value={it.when ?? "항상"} onChange={(e) => onItem({ when: e.target.value })}>
            {whens.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </div>
        <div className={row}>
          <span className="a2-label">쪽 옮기기</span>
          <select className="a2-select" aria-label="쪽 옮기기" value={here} onChange={(e) => onSend(e.target.value)}>
            {pages.map((p, i) => (
              <option key={p.id} value={p.id}>
                {i + 1}쪽 {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className={row}>
          <span className="a2-label">{other.name}에도</span>
          <select className="a2-select" aria-label={`${other.name}에도 넣기`} value="" onChange={(e) => onShare(e.target.value)}>
            <option value="" disabled>
              넣을 쪽 고르기
            </option>
            {other.pages.map((p, i) => (
              <option key={p.id} value={p.id}>
                {i + 1}쪽 {p.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      <SectionForm
        sec={secOf(it)}
        onChange={(change) => onItem({ over: { ...it.over, ...change } }, `over-${it.uid}-${Object.keys(change).join()}`)}
      />
    </div>
  );
}

/* ───────── 오른쪽 · 쪽 ───────── */

function PagePanel({
  page,
  first,
  last,
  only,
  onChange,
  onMove,
  onCopy,
  other,
  onShare,
  onRemove,
}: {
  page: Page;
  first: boolean;
  last: boolean;
  only: boolean;
  onChange: (change: Partial<Page>, tag?: string) => void;
  onMove: (d: number) => void;
  onCopy: () => void;
  other: string;
  onShare: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid min-h-0 flex-1 content-start gap-2.5 overflow-y-auto p-3">
      <label className={row}>
        <span className="a2-label">쪽 이름</span>
        <input className="a2-input" value={page.name} onChange={(e) => onChange({ name: e.target.value }, `name-${page.id}`)} />
      </label>
      <label className={row}>
        <span className="a2-label">부분 이름</span>
        <input className="a2-input" value={page.mark} onChange={(e) => onChange({ mark: e.target.value }, `mark-${page.id}`)} />
      </label>
      <div className={row}>
        <span className="a2-label">보이기</span>
        <span className="flex gap-3">
          <Check label="머리글" on={page.head} onChange={(head) => onChange({ head })} />
          <Check label="쪽 번호" on={page.foot} onChange={(foot) => onChange({ foot })} />
        </span>
      </div>
      <div className={row}>
        <span className="a2-label">바탕</span>
        <select className="a2-select" aria-label="바탕" value={page.bg} onChange={(e) => onChange({ bg: e.target.value as Page["bg"] })}>
          <option value="white">흰색</option>
          <option value="navy">남색</option>
        </select>
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5 border-t border-(--a2-line) pt-3">
        <button type="button" className="a2-btn a2-btn-sm" disabled={first} onClick={() => onMove(-1)}>
          앞으로
        </button>
        <button type="button" className="a2-btn a2-btn-sm" disabled={last} onClick={() => onMove(1)}>
          뒤로
        </button>
        <button type="button" className="a2-btn a2-btn-sm" onClick={onCopy}>
          쪽 복제
        </button>
        <button type="button" className="a2-btn a2-btn-sm" onClick={onShare}>
          {other}에도 넣기
        </button>
        <button type="button" className="a2-btn a2-btn-sm a2-btn-danger" disabled={only} onClick={onRemove}>
          쪽 삭제
        </button>
      </div>
    </div>
  );
}
