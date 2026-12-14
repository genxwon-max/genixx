"use client";

import { Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  PAPER,
  fontCss,
  hexOf,
  pack,
  palette,
  vars,
  type Page,
  type Placed,
  type Pos,
  type Row,
  type Sec,
} from "./reportLayout";
import { secOf } from "./reportSections";
import s from "./reportSection.module.css";

/**
 * 디자인 16 — 섹션 하나를 종이에 그리는 조각과, 섹션을 쪽에 놓는 조각(2026-12-12 요청).
 *
 * 해석 템플릿의 미리 보기 · 조립 규칙의 가운데 쪽 · 왼쪽 작은 쪽 · 전체 미리 보기가 모두 이것을 쓴다.
 * 그래서 어디서 봐도 같은 모양이다.
 */

const pt = (n: number) => `${(n * 4) / 3}px`;

/* ───────── 글 속 표시 ───────── */

const pillOf = (x: string) =>
  x.startsWith("부분") || x.startsWith("때에") || x.startsWith("이번에는")
    ? s.pillYellow
    : x.startsWith("성취") || x.startsWith("발현") || x.startsWith("자주")
      ? s.pillGreen
      : x.startsWith("보완")
        ? s.pillSky
        : s.pillGray;

/** **굵게** · ((금색)) · ~~지운 글~~ · [[꼬리표]] · {{학생 값}} · 줄바꿈 */
export function Rich({ text, strong }: { text: string; strong?: string }) {
  const filled = text
    .replace(/\{\{(.+?)\}\}/g, (m, k) => vars[k] ?? m)
    // 「(5, 9번)」이 줄 끝에서 둘로 나뉘지 않게 한다
    .replace(/\([\d, ~]+번\)/g, (m) => m.replaceAll(" ", "\u00a0"));
  return (
    <>
      {filled.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line.split(/(\*\*.+?\*\*|\(\(.+?\)\)|~~.+?~~|\[\[.+?\]\])/g).map((x, j) => {
            if (x.startsWith("**"))
              return (
                <b key={j} style={strong ? { color: strong, fontWeight: "inherit" } : undefined}>
                  {x.slice(2, -2)}
                </b>
              );
            if (x.startsWith("((")) return <b key={j} className={s.gold}>{x.slice(2, -2)}</b>;
            if (x.startsWith("~~")) return <s key={j} className={s.gone}>{x.slice(2, -2)}</s>;
            if (x.startsWith("[[")) return <span key={j} className={`${s.pill} ${pillOf(x.slice(2))}`}>{x.slice(2, -2)}</span>;
            return <Fragment key={j}>{x}</Fragment>;
          })}
        </Fragment>
      ))}
    </>
  );
}

const str = (v: Row[string]) => (v == null ? "" : String(v));
const num = (v: Row[string]) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const list = (v: Row[string]) =>
  str(v)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const pct = (v: number, max: number) => `${Math.max(0, Math.min(100, (v / (max || 1)) * 100))}%`;

/* ───────── 섹션 ───────── */

export default function ReportSection({ sec, height, dark = false }: { sec: Sec; height?: number; dark?: boolean }) {
  const onNavy = dark || sec.box === "navy";
  const titleHex = onNavy && sec.titleColor === "ink" ? "#fff" : onNavy && sec.titleColor === "gold" ? "#f2d27c" : hexOf(sec.titleColor).hex;
  const own = sec.kind === "heading" || sec.kind === "subject" || sec.kind === "circles";
  return (
    <div
      className={`${s.sec} ${s[`box_${sec.box}`]} ${onNavy ? s.onNavy : ""}`}
      style={{
        minHeight: height,
        height: sec.kind === "space" ? height : undefined,
        fontFamily: fontCss(sec.bodyFont),
        fontSize: pt(sec.bodyPt),
        lineHeight: sec.lh,
        textAlign: sec.align,
      }}
    >
      {sec.showTitle && !own && sec.title && (
        <h4
          className={`${s.title} ${sec.titleLine ? s.titleLine : ""}`}
          style={{ fontFamily: fontCss(sec.titleFont), fontSize: pt(sec.titlePt), color: titleHex }}
        >
          <Rich text={sec.title} />
        </h4>
      )}
      <Content sec={sec} titleHex={titleHex} onNavy={onNavy} />
      {sec.note && !["heading", "item", "branch", "info"].includes(sec.kind) && (
        <p className={s.note}>
          <Rich text={sec.note} />
        </p>
      )}
    </div>
  );
}

function Para({ text }: { text: string }) {
  return (
    <>
      {text.split("\n\n").map((p, i) => (
        <p key={i} className={s.para}>
          <Rich text={p} />
        </p>
      ))}
    </>
  );
}

function Content({ sec, titleHex, onNavy }: { sec: Sec; titleHex: string; onNavy: boolean }) {
  const { rows, opt } = sec;
  const hue = hexOf(opt.color);
  const title = {
    fontFamily: fontCss(sec.titleFont),
    fontSize: pt(sec.titlePt),
    color: titleHex,
  };

  switch (sec.kind) {
    case "heading": {
      const no = /^(\d\d|부록) /.exec(sec.title)?.[1];
      return (
        <>
          {sec.note && <p className={s.eyebrow}>{sec.note}</p>}
          {sec.showTitle && (
            <h3 className={s.heading} style={title}>
              {no && <span className={s.headingNo}>{no} </span>}
              <Rich text={no ? sec.title.slice(no.length + 1) : sec.title} strong={palette.blue.hex} />
            </h3>
          )}
          {sec.text && (
            <p className={s.lead}>
              <Rich text={sec.text} />
            </p>
          )}
        </>
      );
    }

    case "subject":
      return (
        <div className={`${s.subject} ${sec.titleLine ? s.subjectLine : ""}`}>
          {sec.showTitle && (
            <span className="shrink-0" style={{ ...title, lineHeight: 1.1 }}>
              {sec.title}
            </span>
          )}
          <b className="min-w-0 flex-1">
            <Rich text={sec.text} />
          </b>
          {rows.map((r, i) => (
            <span key={i} className={s.score}>
              <small>{str(r.t)}</small>
              <span>
                <em>{str(r.v)}</em>
                <small>{str(r.s)}</small>
              </span>
            </span>
          ))}
        </div>
      );

    case "text":
      return <Para text={sec.text} />;

    case "list":
      return (
        <ul className={s.list}>
          {rows.map((r, i) => (
            <li key={i}>
              {opt.mark !== "없음" && (
                <span className={s.mark} style={{ color: opt.mark === "번호" ? hue.hex : "inherit" }}>
                  {opt.mark === "번호" ? `${i + 1}.` : "•"}
                </span>
              )}
              <span>
                {str(r.t) && <b>{str(r.t)} </b>}
                <Rich text={str(r.d)} />
                {str(r.n) && <small className={s.dim}> {str(r.n)}</small>}
              </span>
            </li>
          ))}
        </ul>
      );

    case "hbar":
      return (
        <div className={s.bars}>
          {rows.map((r, i) => {
            const v = num(r.v) ?? 0;
            const max = num(r.max) ?? 10;
            return (
              <div key={i} className={s.barRow}>
                <b className={s.barName}>{str(r.t)}</b>
                <Track v={v} max={max} refAt={opt.ref ? num(r.ref) : null} hex={hue.hex} seg={opt.seg} />
                {opt.value && (
                  <span className={s.barValue}>
                    <b>{v}</b> / {max}
                    {str(r.u)}
                  </span>
                )}
                {str(r.s) && (
                  <span className={s.barSide}>
                    <Rich text={str(r.s)} />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      );

    case "barsText":
      return (
        <div>
          {rows.map((r, i) => {
            const v = num(r.v);
            return (
              <div key={i} className={s.barsText}>
                <b style={{ color: onNavy ? "#fff" : palette.navy.hex, fontSize: "1.2em" }}>{str(r.t)}</b>
                {v == null ? (
                  <span className={s.barsTextBar}>
                    <span className={`${s.pill} ${s.pillYellow}`}>이번에는 판정하지 않음</span>
                  </span>
                ) : (
                  <span className={s.barsTextBar}>
                    <Track v={v} max={10} refAt={opt.ref ? num(r.ref) : null} hex={hue.hex} label />
                    {opt.value && (
                      <span className={s.barsTextValue}>
                        <b style={{ color: hue.hex }}>{v}</b> <small>/ 10</small>
                      </span>
                    )}
                  </span>
                )}
                <span>
                  <Rich text={str(r.d)} />
                </span>
              </div>
            );
          })}
        </div>
      );

    case "vbar":
      return <VBar sec={sec} />;
    case "radar":
      return <Radar sec={sec} />;
    case "dots":
      return <Dots sec={sec} />;

    case "heat":
      return (
        <table className={s.heat}>
          <thead>
            <tr>
              {sec.cols.map((c, i) => (
                <th key={i}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sec.cells.map((row, i) => (
              <tr key={i}>
                {row.map((c, j) => {
                  if (j === 0) return <th key={j}>{c}</th>;
                  const [a, b] = c.split("/").map(Number);
                  const k = b ? a / b : 0;
                  return (
                    <td
                      key={j}
                      style={{
                        background: `color-mix(in srgb, #2c6a52 ${Math.round(k * 100)}%, #edf2f0)`,
                        color: k > 0.45 ? "#fff" : "#333",
                      }}
                    >
                      {c.replace("/", " / ")}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      );

    case "chips":
      return (
        <div>
          {rows.map((r, i) => {
            const a = list(r.a);
            const p = list(r.p);
            const b = list(r.b);
            const x = list(r.x);
            const y = list(r.y);
            const z = list(r.z);
            const all = [...a, ...p, ...b].sort((m, n) => Number(m) - Number(n));
            return (
              <div key={i} className={s.chipRow}>
                <b>{str(r.t)}</b>
                <span className={s.chipSet}>
                  {all.map((no) => (
                    <span
                      key={no}
                      className={`${s.chip} ${a.includes(no) ? s.chipA : p.includes(no) ? s.chipP : s.chipB} ${x.includes(no) ? s.chipX : ""}`}
                    >
                      {no}
                      {(y.includes(no) || z.includes(no)) && (
                        <i style={{ background: y.includes(no) ? palette.teal.hex : palette.blue.hex }} />
                      )}
                    </span>
                  ))}
                </span>
              </div>
            );
          })}
          {opt.legend && (
            <p className={`${s.note} ${s.legend}`}>
              <span><i className={`${s.key} ${s.chipA}`} /> 성취</span>
              <span><i className={`${s.key} ${s.chipP}`} /> 부분 성취</span>
              <span><i className={`${s.key} ${s.chipB}`} /> 보완 과제</span>
              {rows.some((r) => str(r.x)) && <span><i className={`${s.key} ${s.chipA} ${s.chipX}`} /> 교차 문항</span>}
              <span><i className={s.dotKey} style={{ background: palette.teal.hex }} /> 사고 과정 발현</span>
              <span><i className={s.dotKey} style={{ background: palette.blue.hex }} /> 사고 과정 보완 과제</span>
            </p>
          )}
        </div>
      );

    case "table":
      return (
        <>
          {sec.text && <Para text={sec.text} />}
          <table className={s.table}>
            <colgroup>
              {sec.cols.map((_, i) => (
                <col key={i} style={{ width: `${sec.widths[i] ?? 100 / sec.cols.length}%` }} />
              ))}
            </colgroup>
            {opt.head && (
              <thead>
                <tr>
                  {sec.cols.map((c, i) => (
                    <th key={i}>{c}</th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {sec.cells.map((row, i) => (
                <tr key={i}>
                  {row.map((c, j) => (
                    <td key={j} className={opt.key && j === 0 ? s.keyCell : ""}>
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      );

    case "cards":
      return (
        <div className={s.grid} style={{ gridTemplateColumns: `repeat(${opt.per ?? 3}, minmax(0, 1fr))` }}>
          {rows.map((r, i) => (
            <div key={i} className={s.card} style={r.c ? { borderTop: `2px solid ${hexOf(r.c).hex}` } : undefined}>
              {str(r.s) && <small className={s.dim}>{str(r.s)}</small>}
              <b className={s.cardName}>{str(r.t)}</b>
              {str(r.g) && (
                <span>
                  <span className={`${s.pill} ${pillOf(str(r.g))}`}>{str(r.g)}</span>
                </span>
              )}
              <span>
                <Rich text={str(r.d)} />
              </span>
            </div>
          ))}
        </div>
      );

    case "steps":
      return (
        <div className={s.steps} style={{ gridTemplateColumns: `repeat(${rows.length || 1}, minmax(0, 1fr))` }}>
          {rows.map((r, i) => (
            <div key={i}>
              <span className={s.stepNo}>{String(i + 1).padStart(2, "0")}</span>
              <b>{str(r.t)}</b>
              <span className={s.dim}>
                <Rich text={str(r.d)} />
              </span>
            </div>
          ))}
        </div>
      );

    case "quad":
      return (
        <div className={s.grid} style={{ gridTemplateColumns: `repeat(${opt.per ?? 2}, minmax(0, 1fr))`, gap: 5 }}>
          {rows.map((r, i) => (
            <div key={i} className={s.quad} style={{ background: hexOf(r.c).soft }}>
              {str(r.s) && <small>{str(r.s)}</small>}
              <span className="flex items-baseline justify-between gap-2">
                <b style={str(r.d) ? undefined : { color: palette.navy.hex, fontSize: "1.35em" }}>{str(r.t)}</b>
                {opt.value && <b style={{ color: palette.navy.hex, fontSize: "1.4em" }}>{list(r.d).length}</b>}
              </span>
              {str(r.d) && (
                <span className={s.quadSet}>
                  {list(r.d).map((x) => (
                    <i key={x}>{x}</i>
                  ))}
                </span>
              )}
            </div>
          ))}
        </div>
      );

    case "item": {
      const [answer, ...rest] = rows;
      return (
        <div className={s.item}>
          <p>
            <Rich text={sec.text} />
          </p>
          {sec.note && <p className={s.dim}>{sec.note}</p>}
          {answer && (
            <div className={s.answer}>
              <b className={s.gold}>{str(answer.t)}</b>
              <span style={{ fontFamily: fontCss("myeongjo"), fontSize: "1.1em" }}>{str(answer.d)}</span>
            </div>
          )}
          <div className={s.grid} style={{ gridTemplateColumns: `repeat(${rest.length || 1}, minmax(0, 1fr))` }}>
            {rest.map((r, i) => (
              <div key={i}>
                <b style={{ color: palette.navy.hex }}>{str(r.t)}</b>
                <p>
                  <Rich text={str(r.d)} />
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "info":
      if (sec.text === "로고")
        return (
          <div className={s.brand}>
            <span>
              <b className={s.logo}>모두의 재능</b>
              <small>{sec.note}</small>
            </span>
            {rows.map((r, i) => (
              <span key={i} className={s.stamp}>
                {str(r.t)} {str(r.d)}
              </span>
            ))}
          </div>
        );
      if (sec.text === "머리 띠")
        return (
          <div className={s.band}>
            <b className={s.logo}>모두의 재능</b>
            <span className={s.stamp}>{sec.note}</span>
            <div style={{ gridTemplateColumns: `repeat(${rows.length || 1}, auto)` }}>
              {rows.map((r, i) => (
                <span key={i}>
                  <small>{str(r.t)}</small>{" "}
                  <b>
                    <Rich text={str(r.d)} />
                  </b>
                </span>
              ))}
            </div>
          </div>
        );
      if (sec.text === "이름표")
        return (
          <div className="flex flex-wrap gap-2">
            {rows.map((r, i) => (
              <span key={i} className={s.axis}>
                <small>{str(r.t)}</small> <b>{str(r.d)}</b>
              </span>
            ))}
          </div>
        );
      return (
        <div className={s.info} style={{ gridTemplateColumns: `repeat(${rows.length || 1}, minmax(0, 1fr))` }}>
          {rows.map((r, i) => (
            <span key={i}>
              <small>{str(r.t)}</small>
              <b>
                <Rich text={str(r.d)} />
              </b>
            </span>
          ))}
        </div>
      );

    case "branch":
      return (
        <div className={s.branch}>
          <span className={s.branchFrom}>
            <b>{sec.text}</b>
            <small>{sec.note}</small>
          </span>
          <span className={s.dim}>→</span>
          <span className="grid gap-1">
            {rows.map((r, i) => (
              <span key={i} className={s.branchTo} style={{ background: hexOf(r.c).soft, borderColor: hexOf(r.c).hex }}>
                <b>{str(r.t)}</b>
                <small>{str(r.d)}</small>
              </span>
            ))}
          </span>
        </div>
      );

    case "circles":
      return <Circles sec={sec} />;

    case "image":
      return (
        <div className={s.image}>
          {sec.img ? (
            // eslint-disable-next-line @next/next/no-img-element -- 올린 사진은 blob 주소라 next/image가 다루지 못한다
            <img src={sec.img} alt={sec.note || sec.title} style={{ objectFit: opt.fit === "채우기" ? "cover" : "contain" }} />
          ) : (
            <span className={s.imageEmpty}>이미지 없음</span>
          )}
        </div>
      );

    case "space":
      return null;
  }
}

/* ───────── 그래프 ───────── */

function Track({
  v,
  max,
  refAt,
  hex,
  seg,
  label,
}: {
  v: number;
  max: number;
  refAt: number | null;
  hex: string;
  seg?: boolean;
  label?: boolean;
}) {
  return (
    <span className={s.track}>
      <span className={s.fill} style={{ width: pct(v, max), background: hex }} />
      {seg && <span className={s.seg} />}
      {refAt != null && (
        <span className={s.ref} style={{ left: pct(refAt, max) }}>
          {label && <small>발달 상한 {refAt}</small>}
        </span>
      )}
    </span>
  );
}

const tx = (x: number, y: number, v: string, o: React.SVGProps<SVGTextElement> = {}) => (
  <text x={x} y={y} textAnchor="middle" fontSize="10" fill="#444" {...o}>
    {v}
  </text>
);

/** 그림의 글자 크기가 상자 크기에 따라 늘어나지 않게 상자의 실제 크기로 그린다 */
function Drawn({ children }: { children: (w: number, h: number) => React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 300, h: 200 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () =>
      setSize((was) => (was.w === el.offsetWidth && was.h === el.offsetHeight ? was : { w: el.offsetWidth, h: el.offsetHeight }));
    read();
    const ob = new ResizeObserver(read);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  return (
    <div ref={ref} className={s.drawn}>
      <svg viewBox={`0 0 ${size.w} ${size.h}`} className={s.svg} role="img">
        {children(size.w, size.h)}
      </svg>
    </div>
  );
}

function Legend({ hex, refName }: { hex: string; refName?: string }) {
  return (
    <p className={`${s.note} ${s.legend}`}>
      <span><i className={s.lineKey} style={{ borderColor: hex }} /> 학생 점수</span>
      {refName && <span><i className={s.lineKey} style={{ borderColor: palette.gold.hex, borderStyle: "dashed" }} /> {refName}</span>}
    </p>
  );
}

function Radar({ sec }: { sec: Sec }) {
  const { rows, opt } = sec;
  const hex = hexOf(opt.color).hex;
  /** 글자는 본문 크기를 따른다 — 처음 크기(8pt)일 때 10px */
  const big = sec.bodyPt / 8;
  return (
    <>
      <Drawn>
        {(w, h) => {
          const k = rows.length;
          const cx = w / 2;
          const cy = h / 2;
          const R = Math.max(20, Math.min(w / 2 - 58 * big, h / 2 - 32 * big));
          const at = (i: number, v: number) => {
            const a = (Math.PI * 2 * i) / k - Math.PI / 2;
            return [cx + Math.cos(a) * R * (v / 10), cy + Math.sin(a) * R * (v / 10)] as const;
          };
          const poly = (f: (r: Row) => number) => rows.map((r, i) => at(i, f(r)).join(",")).join(" ");
          if (k < 3) return tx(cx, cy, "꼭짓점을 3개 이상 넣어 주세요");
          return (
            <>
              {[10, 7.5, 5, 2.5].map((v) => (
                <polygon key={v} points={poly(() => v)} fill="none" stroke="#cfd4dc" strokeWidth="1" />
              ))}
              {rows.map((_, i) => {
                const [x, y] = at(i, 10);
                return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#dfe3e9" />;
              })}
              {opt.ref && (
                <polygon points={poly((r) => num(r.ref) ?? 0)} fill="none" stroke={palette.gold.hex} strokeWidth="1.4" strokeDasharray="4 3" />
              )}
              <polygon points={poly((r) => num(r.v) ?? 0)} fill={hex} fillOpacity="0.16" stroke={hex} strokeWidth="1.8" />
              {rows.map((r, i) => {
                const [x, y] = at(i, num(r.v) ?? 0);
                const a = (Math.PI * 2 * i) / k - Math.PI / 2;
                const lx = cx + Math.cos(a) * (R + 30 * big);
                const ly = cy + Math.sin(a) * (R + 18 * big);
                return (
                  <g key={i}>
                    <circle cx={x} cy={y} r="2.8" fill={hex} />
                    {tx(lx, ly, str(r.t), { fontSize: 10 * big, fontWeight: 700, fill: "#222" })}
                    {opt.value && (
                      <text x={lx} y={ly + 12 * big} textAnchor="middle" fontSize={9.5 * big} fill="#888">
                        <tspan fill={hex} fontWeight={700}>
                          {str(r.v)}
                        </tspan>
                        {opt.ref && num(r.ref) != null ? ` / ${r.ref}` : ""}
                      </text>
                    )}
                  </g>
                );
              })}
            </>
          );
        }}
      </Drawn>
      {opt.legend && <Legend hex={hex} refName={opt.ref ? "발달 상한" : undefined} />}
    </>
  );
}

function VBar({ sec }: { sec: Sec }) {
  const { rows, opt } = sec;
  const hex = hexOf(opt.color).hex;
  return (
    <>
      <Drawn>
        {(w, h) => {
          const top = 16;
          const bottom = h - 20;
          const left = 22;
          const step = (w - left) / Math.max(1, rows.length);
          const bar = Math.min(46, step * 0.5);
          const max = Math.max(1, ...rows.map((r) => num(r.max) ?? 10));
          const yOf = (v: number) => bottom - (bottom - top) * Math.min(1, v / max);
          return (
            <>
              {[0, 0.25, 0.5, 0.75, 1].map((k) => (
                <g key={k}>
                  <line x1={left} x2={w} y1={yOf(max * k)} y2={yOf(max * k)} stroke={k ? "#e6e9ee" : "#8d95a3"} />
                  {tx(left - 5, yOf(max * k) + 3, String(Math.round(max * k * 10) / 10), { textAnchor: "end", fontSize: 8.5, fill: "#888" })}
                </g>
              ))}
              {rows.map((r, i) => {
                const x = left + step * (i + 0.5);
                const v = num(r.v) ?? 0;
                const rf = opt.ref ? num(r.ref) : null;
                return (
                  <g key={i}>
                    <rect x={x - bar / 2} width={bar} y={yOf(v)} height={Math.max(0, bottom - yOf(v))} fill={hex} />
                    {rf != null && (
                      <line x1={x - bar / 2 - 6} x2={x + bar / 2 + 6} y1={yOf(rf)} y2={yOf(rf)} stroke={palette.gold.hex} strokeWidth="2" />
                    )}
                    {opt.value && tx(x, yOf(v) - 4, String(v), { fontWeight: 700, fill: hex })}
                    {tx(x, h - 6, str(r.t), { fontWeight: 700, fill: "#222" })}
                  </g>
                );
              })}
            </>
          );
        }}
      </Drawn>
      {opt.legend && <Legend hex={hex} refName={opt.ref ? "발달 상한" : undefined} />}
    </>
  );
}

const scale = ["전혀 아니다", "아니다", "그렇다", "매우 그렇다"];
function Dots({ sec }: { sec: Sec }) {
  const { rows, opt } = sec;
  return (
    <>
      <Drawn>
        {(w, h) => {
          const left = 66;
          const right = w - 30;
          const xOf = (v: number) => left + ((right - left) * (v - 1)) / 3;
          const step = (h - 30) / Math.max(1, rows.length);
          return (
            <>
              {scale.map((x, i) => (
                <g key={x}>
                  <line x1={xOf(i + 1)} x2={xOf(i + 1)} y1="4" y2={h - 26} stroke="#e3e6ec" />
                  {tx(xOf(i + 1), h - 10, `${i + 1} · ${x}`, { fontSize: 8.5, fill: "#777" })}
                </g>
              ))}
              {rows.map((r, i) => {
                const y = 4 + step * (i + 0.5);
                const a = num(r.v);
                const b = num(r.ref);
                return (
                  <g key={i}>
                    {tx(left - 10, y + 3, str(r.t), { textAnchor: "end", fontWeight: 700, fill: "#222" })}
                    <line x1={left} x2={right} y1={y} y2={y} stroke="#dcdfe5" />
                    {a != null && b != null && <line x1={xOf(a)} x2={xOf(b)} y1={y} y2={y} stroke={palette.navy.hex} strokeWidth="2" />}
                    {b != null && <circle cx={xOf(b)} cy={y} r="5" fill="#fff" stroke={palette.gold.hex} strokeWidth="2" />}
                    {a != null && <circle cx={xOf(a)} cy={y} r="3.2" fill={palette.navy.hex} />}
                  </g>
                );
              })}
            </>
          );
        }}
      </Drawn>
      {opt.legend && (
        <p className={`${s.note} ${s.legend}`}>
          <span><i className={s.dotKey} style={{ background: palette.navy.hex }} /> 학생</span>
          <span><i className={s.dotKey} style={{ border: `2px solid ${palette.gold.hex}` }} /> 보호자</span>
        </p>
      )}
    </>
  );
}

function Circles({ sec }: { sec: Sec }) {
  const { rows } = sec;
  return (
    <div className={s.circles}>
      <div className={s.circleLines}>
        <Drawn>
          {(w, h) => {
            const step = w / Math.max(1, rows.length);
            return rows.map((r, i) => (
              <line key={i} x1={step * (i + 0.5)} y1={h * 0.5} x2={w / 2} y2={h} stroke={hexOf(r.c).hex} strokeDasharray="4 3" strokeWidth="1.3" />
            ));
          }}
        </Drawn>
      </div>
      <div className={s.circleRow}>
        {rows.map((r, i) => (
          <div key={i} className={s.circle} style={{ borderColor: hexOf(r.c).hex }}>
            <b style={{ color: hexOf(r.c).hex, fontSize: "1.3em" }}>{str(r.t)}</b>
            <span className={s.circleBig}>{str(r.v)}</span>
            <small className={s.dim}>{str(r.d)}</small>
          </div>
        ))}
      </div>
      <div className={s.circleEnd}>
        {sec.showTitle || sec.title ? <b>{sec.title}</b> : null}
        <span>
          <Rich text={sec.text} />
        </span>
      </div>
    </div>
  );
}

/* ───────── 쪽 ───────── */

/** 섹션의 실제 높이를 재어 올린다 */
export function Measured({
  uid,
  onSize,
  children,
}: {
  uid: string;
  onSize: (uid: string, h: number) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => onSize(uid, el.offsetHeight);
    read();
    const ob = new ResizeObserver(read);
    ob.observe(el);
    return () => ob.disconnect();
  }, [uid, onSize]);
  return <div ref={ref}>{children}</div>;
}

export function useHeights() {
  const [heights, setHeights] = useState<Record<string, number>>({});
  const onSize = useCallback(
    (uid: string, h: number) => setHeights((was) => (was[uid] === h ? was : { ...was, [uid]: h })),
    [],
  );
  return { heights, onSize };
}

/**
 * A4 한 장. 섹션마다 높이를 재어 차례대로 놓는다.
 * wrap — 편집 화면이 섹션 둘레에 손잡이를 두를 때 쓴다.
 */
export function PaperPage({
  page,
  no,
  total,
  doc = "정밀본",
  scale: zoom = 1,
  paperRef,
  grid = false,
  wrap,
  onLayout,
  under,
}: {
  page: Page;
  no: number;
  total: number;
  /** 아래 글에 적는 리포트 이름 */
  doc?: string;
  scale?: number;
  paperRef?: React.Ref<HTMLDivElement>;
  grid?: boolean;
  wrap?: (item: Placed, pos: Pos, body: React.ReactNode) => React.ReactNode;
  onLayout?: (heights: Record<string, number>, end: number) => void;
  under?: React.ReactNode;
}) {
  const { heights, onSize } = useHeights();
  const { pos, end } = useMemo(() => pack(page.items, (p) => heights[p.uid] ?? p.h ?? 60), [page.items, heights]);
  useLayoutEffect(() => onLayout?.(heights, end), [onLayout, heights, end]);
  const navy = page.bg === "navy";
  return (
    <div style={{ width: PAPER.w * zoom, height: PAPER.h * zoom }} className="shrink-0">
      <div
        ref={paperRef}
        className={`${s.paper} ${navy ? s.paperNavy : ""}`}
        style={{ width: PAPER.w, height: PAPER.h, transform: `scale(${zoom})` }}
      >
        {page.head && (
          <div className={s.pageHead}>
            <span>
              <b>{page.mark}</b> {page.name}
            </span>
            <span>
              {vars.학년} · {vars.응시일} 시행
            </span>
          </div>
        )}
        <div className={s.pageBody} style={{ left: PAPER.left, top: PAPER.top, right: PAPER.left, bottom: PAPER.bottom }}>
          {grid && (
            <div className={s.gridLines} aria-hidden>
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          )}
          {page.items.map((it) => {
            const p = pos[it.uid];
            const body = (
              <Measured uid={it.uid} onSize={onSize}>
                <ReportSection sec={secOf(it)} height={it.h} dark={navy} />
              </Measured>
            );
            return wrap ? (
              <Fragment key={it.uid}>{wrap(it, p, body)}</Fragment>
            ) : (
              <div key={it.uid} className={s.placed} style={{ left: p.x, top: p.y, width: p.w }}>
                {body}
              </div>
            );
          })}
        </div>
        {page.foot && (
          <div className={s.pageFoot}>
            <span>모두의 재능 학부모용 {doc}</span>
            <span>
              {no} / {total}
            </span>
          </div>
        )}
        {under}
      </div>
    </div>
  );
}
