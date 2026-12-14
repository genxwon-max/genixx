"use client";

import {
  boxes,
  fonts,
  kindOf,
  palette,
  rowFields,
  vars,
  type ColorId,
  type FontId,
  type Kind,
  type Opt,
  type Row,
  type Sec,
} from "./reportLayout";
import { BY_AI, BY_FIXED, binds, charts, fillable, isLive, rowsFrom, sourceOf, sources, unbound } from "./reportData";

/**
 * 디자인 16 — 섹션 하나의 값을 고치는 칸들(2026-12-12 요청).
 *
 * 해석 템플릿(한 개 고치기)과 조립 규칙(고른 섹션)이 같은 칸을 쓴다. 해석 템플릿에서 고치면 그
 * 템플릿을 쓰는 모든 쪽이 바뀌고, 조립 규칙에서 고치면 그 자리만 바뀐다.
 *
 * 글은 AI가 쓴다 — 사람은 「써야 할 내용」과 「예시」를 적는다. 검사 안내처럼 누구에게나 같은 글만 직접 쓴다.
 *
 * 종류마다 쓰는 칸만 보인다 — 글에는 막대 색이 없고, 빈칸에는 글꼴이 없다.
 */

const line = "grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-2";

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={line}>
      <span className="a2-label">{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

function Group({ title, right, children }: { title: string; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="grid gap-2 border-b border-(--a2-line) px-3 py-3 last:border-b-0">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <h3 className="a2-t-sm font-bold text-(--a2-ink)">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Check({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 a2-t-sm text-(--a2-ink-2)">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/** 글자 크기 — 누르거나 바로 친다 */
function Size({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.max(5, Math.min(60, Math.round(v * 2) / 2)));
  return (
    <span className="inline-flex items-center gap-1">
      <button type="button" className="a2-btn a2-btn-sm !px-2" aria-label={`${label} 줄이기`} onClick={() => set(value - 0.5)}>
        −
      </button>
      <input
        type="number"
        step={0.5}
        min={5}
        max={60}
        aria-label={label}
        value={value}
        onChange={(e) => e.target.value && onChange(Number(e.target.value))}
        onBlur={() => set(value)}
        className="a2-input a2-mono !w-14 !px-1.5 text-center"
      />
      <button type="button" className="a2-btn a2-btn-sm !px-2" aria-label={`${label} 키우기`} onClick={() => set(value + 0.5)}>
        ＋
      </button>
      <span className="a2-t-xs text-(--a2-ink-3)">pt</span>
    </span>
  );
}

function FontPick({ label, value, onChange }: { label: string; value: FontId; onChange: (v: FontId) => void }) {
  return (
    <select
      className="a2-select"
      aria-label={label}
      value={value}
      style={{ fontFamily: fonts.find((f) => f.id === value)!.css }}
      onChange={(e) => onChange(e.target.value as FontId)}
    >
      {fonts.map((f) => (
        <option key={f.id} value={f.id} style={{ fontFamily: f.css }}>
          {f.label}
        </option>
      ))}
    </select>
  );
}

function Swatches({
  label,
  value,
  ids,
  onChange,
}: {
  label: string;
  value?: string;
  ids: ColorId[];
  onChange: (v: ColorId) => void;
}) {
  return (
    <span role="radiogroup" aria-label={label} className="inline-flex gap-1">
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          aria-label={palette[id].label}
          title={palette[id].label}
          onClick={() => onChange(id)}
          className="h-6 w-6 rounded-(--a2-radius) border-2 border-white"
          style={{
            background: palette[id].hex,
            outline: value === id ? "2px solid var(--a2-accent)" : "1px solid var(--a2-line-2)",
          }}
        />
      ))}
    </span>
  );
}

function Seg<V extends string | number>({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: V;
  items: { v: V; label: string }[];
  onChange: (v: V) => void;
}) {
  return (
    <span role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1">
      {items.map((x) => (
        <button
          key={x.v}
          type="button"
          role="radio"
          aria-checked={value === x.v}
          onClick={() => onChange(x.v)}
          className={`a2-btn a2-btn-sm ${value === x.v ? "!border-(--a2-accent) !bg-(--a2-accent-soft) !text-(--a2-accent-2)" : ""}`}
        >
          {x.label}
        </button>
      ))}
    </span>
  );
}

const main: ColorId[] = ["navy", "blue", "teal", "gold", "ink"];
const soft: ColorId[] = ["navy", "teal", "gold", "green", "yellow", "sky", "orange"];

/** 글 칸을 쓰는 종류와 그 이름 */
const textName: Partial<Record<Kind, string>> = {
  heading: "제목 아래 글",
  subject: "한 줄 글",
  text: "글",
  table: "표 위 글",
  item: "문항 줄",
  branch: "왼쪽 이름",
  circles: "통합 소견",
};
/* 문항 줄 · 왼쪽 이름은 글이 아니라 값이다 */
const plain: Kind[] = ["branch"];
const noteName: Partial<Record<Kind, string>> = {
  heading: "제목 위 글",
  item: "문항 아래 글",
  branch: "왼쪽 작은 글",
  image: "사진 설명",
};
const noNote: Kind[] = ["space", "subject", "info"];
export const written: Kind[] = ["heading", "subject", "text", "list", "barsText", "cards", "item", "table", "circles", "quad"];
/** AI 섹션에서 항목마다 AI 생성 · 변하지 않음을 고르는 종류 */
const rowWritten: Kind[] = ["list", "barsText", "cards", "quad", "item"];

export default function SectionForm({ sec, onChange }: { sec: Sec; onChange: (change: Partial<Sec>) => void }) {
  const k = sec.kind;
  const kind = kindOf(k);
  const fields = rowFields[k];
  const ai = sec.mode === "AI" && written.includes(k);
  const setOpt = (o: Partial<Opt>) => onChange({ opt: { ...sec.opt, ...o } });
  const flag = (id: "value" | "ref" | "seg" | "legend" | "head" | "key", label: string) => (
    <Check key={id} label={label} on={!!sec.opt[id]} onChange={(on) => setOpt({ [id]: on })} />
  );

  const shows =
    k === "hbar"
      ? [flag("value", "숫자"), flag("seg", "열 칸 눈금"), flag("ref", "기준선")]
      : k === "barsText"
        ? [flag("value", "숫자"), flag("ref", "기준선")]
        : k === "vbar" || k === "radar"
          ? [flag("value", "숫자"), flag("ref", "기준선"), flag("legend", "색 설명")]
          : k === "dots" || k === "chips"
            ? [flag("legend", "색 설명")]
            : k === "table"
              ? [flag("head", "머리 줄"), flag("key", "첫 칸 진하게")]
              : k === "quad"
                ? [flag("value", "문항 수")]
                : [];

  if (k === "space")
    return <p className="px-3 py-4 a2-t-sm text-(--a2-ink-3)">빈 자리입니다. 아래쪽 선을 끌어 높이를 바꿉니다.</p>;

  const addRow = (by?: string) => onChange({ rows: [...sec.rows, { ...newRow(k, sec.rows.length), by }] });
  const src = sourceOf(sec.src);
  const left = unbound(sec);

  /* AI가 쓰는 섹션은 항목의 글이 곧 예시라 「써야 할 내용」 바로 아래에, 그래프는 들어갈 값이 먼저라 맨 위에 둔다 */
  const first = ai || binds(sec) || fillable.includes(k);
  const items = (
    <>
      {charts.includes(k) && (
        <Group title="값">
          <Line label="가져올 값">
            <select
              className="a2-select"
              aria-label="가져올 값"
              value={sec.src}
              onChange={(e) => onChange({ src: e.target.value })}
            >
              {sources.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Line>
          {src ? (
            <p className="a2-hint">아래 값은 예시입니다. 리포트를 만들 때 학생의 실제 값({src.goes})으로 바뀝니다.</p>
          ) : (
            k !== "table" && k !== "cards" && k !== "quad" && <p className="a2-hint">아래 값이 모든 리포트에 똑같이 나갑니다.</p>
          )}
          {left > 0 && (
            <div className="flex flex-wrap items-center gap-2 a2-t-sm" style={{ color: "var(--a2-danger)" }}>
              들어갈 값을 고르지 않은 {kind.rowName} {left}개
              {fillable.includes(k) && (
                <button type="button" className="a2-btn a2-btn-sm" onClick={() => onChange({ rows: rowsFrom(k, sec.src) })}>
                  「{sec.src}」 값으로 채우기
                </button>
              )}
            </div>
          )}
        </Group>
      )}

      {fields && (
        <Group
          title={kind.rowName ?? "항목"}
          right={
            ai && rowWritten.includes(k) ? (
              <span className="flex gap-1">
                <button type="button" className="a2-btn a2-btn-sm" onClick={() => addRow()}>
                  ＋ {BY_AI}
                </button>
                <button type="button" className="a2-btn a2-btn-sm" onClick={() => addRow(BY_FIXED)}>
                  ＋ {BY_FIXED}
                </button>
              </span>
            ) : (
              <button type="button" className="a2-btn a2-btn-sm" onClick={() => addRow()}>
                ＋ {kind.rowName}
              </button>
            )
          }
        >
          {sec.rows.map((r, i) => (
            <RowEdit
              key={i}
              sec={sec}
              ai={ai && rowWritten.includes(k)}
              row={r}
              no={i + 1}
              last={i === sec.rows.length - 1}
              onChange={(next) => onChange({ rows: sec.rows.map((x, j) => (j === i ? next : x)) })}
              onRemove={() => onChange({ rows: sec.rows.filter((_, j) => j !== i) })}
              onUp={() => onChange({ rows: swap(sec.rows, i, i - 1) })}
              onDown={() => onChange({ rows: swap(sec.rows, i, i + 1) })}
            />
          ))}
        </Group>
      )}

      {(k === "table" || k === "heat") && <TableGroup sec={sec} onChange={onChange} />}
    </>
  );

  return (
    <div>
      {written.includes(k) && (
        <Group
          title="글"
          right={
            <Seg
              label="글을 쓰는 곳"
              value={sec.mode}
              items={[
                { v: "AI", label: "AI 생성" },
                { v: "고정", label: "변하지 않는 글" },
              ]}
              onChange={(mode) =>
                onChange({ mode, colBy: sec.colBy.map((c) => (mode === "고정" && c === BY_AI ? BY_FIXED : c)) })
              }
            />
          }
        >
          {ai && (
            <>
              <label className="grid gap-1">
                <span className="a2-label">써야 할 내용</span>
                <textarea
                  className="a2-textarea"
                  rows={Math.max(4, sec.ask.split("\n").length + 1)}
                  placeholder="AI가 이 섹션에 무엇을 써야 하는지 적습니다"
                  value={sec.ask}
                  onChange={(e) => onChange({ ask: e.target.value })}
                />
              </label>
              {!sec.ask.trim() && (
                <p className="a2-t-xs" style={{ color: "var(--a2-danger)" }}>
                  써야 할 내용을 적어 주세요
                </p>
              )}
            </>
          )}
          {textName[k] && (
            <label className="grid gap-1">
              <span className="a2-label">
                {!ai ? textName[k] : k === "table" || k === "item" ? `${textName[k]} 예시` : "예시"}
              </span>
              <textarea
                className="a2-textarea"
                rows={k === "text" ? 5 : 2}
                value={sec.text}
                onChange={(e) => onChange({ text: e.target.value })}
              />
            </label>
          )}
          {!ai && <p className="a2-hint">적은 글이 모든 리포트에 똑같이 나갑니다.</p>}
          {!ai && (k === "text" || k === "heading") && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="a2-t-xs text-(--a2-ink-3)">학생 값 넣기</span>
              {Object.keys(vars).map((v) => (
                <button
                  key={v}
                  type="button"
                  className="a2-btn a2-btn-sm"
                  onClick={() => onChange({ text: `${sec.text}{{${v}}}` })}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
          {ai && (
            <>
              <Line label={fields || k === "table" ? "한 줄 최대" : "최대 길이"}>
                <input
                  type="number"
                  min={10}
                  step={10}
                  aria-label="최대 글자 수"
                  className="a2-input a2-mono !w-20"
                  value={sec.max}
                  onChange={(e) => onChange({ max: Number(e.target.value) })}
                />
                <span className="a2-t-xs text-(--a2-ink-3)">자</span>
              </Line>
            </>
          )}
        </Group>
      )}
      {first && items}

      <Group
        title="제목"
        right={<Check label="제목 표시" on={sec.showTitle} onChange={(showTitle) => onChange({ showTitle })} />}
      >
        {sec.showTitle && (
          <>
            <textarea
              className="a2-textarea !min-h-9"
              rows={sec.title.includes("\n") ? 2 : 1}
              aria-label="제목"
              value={sec.title}
              onChange={(e) => onChange({ title: e.target.value })}
            />
            {ai && k === "heading" && (
              <Check label="제목도 AI 생성 (지금 제목은 예시)" on={!!sec.titleAi} onChange={(titleAi) => onChange({ titleAi })} />
            )}
            <Line label="폰트">
              <FontPick label="제목 폰트" value={sec.titleFont} onChange={(titleFont) => onChange({ titleFont })} />
            </Line>
            <Line label="크기">
              <Size label="제목 크기" value={sec.titlePt} onChange={(titlePt) => onChange({ titlePt })} />
            </Line>
            <Line label="색">
              <Swatches label="제목 색" value={sec.titleColor} ids={main} onChange={(titleColor) => onChange({ titleColor })} />
              {k !== "heading" && <Check label="아래 선" on={sec.titleLine} onChange={(titleLine) => onChange({ titleLine })} />}
            </Line>
          </>
        )}
      </Group>

      <Group title="본문 모양">
        {k !== "image" && (
          <>
            <Line label="폰트">
              <FontPick label="본문 폰트" value={sec.bodyFont} onChange={(bodyFont) => onChange({ bodyFont })} />
            </Line>
            <Line label="크기">
              <Size label="본문 크기" value={sec.bodyPt} onChange={(bodyPt) => onChange({ bodyPt })} />
            </Line>
            <Line label="줄 간격">
              <Seg
                label="줄 간격"
                value={sec.lh < 1.5 ? 1.4 : sec.lh < 1.75 ? 1.6 : 1.9}
                items={[
                  { v: 1.4, label: "좁게" },
                  { v: 1.6, label: "보통" },
                  { v: 1.9, label: "넓게" },
                ]}
                onChange={(lh) => onChange({ lh })}
              />
            </Line>
            {(k === "text" || k === "heading") && (
              <Line label="정렬">
                <Seg
                  label="정렬"
                  value={sec.align}
                  items={[
                    { v: "left", label: "왼쪽" },
                    { v: "center", label: "가운데" },
                    { v: "right", label: "오른쪽" },
                  ]}
                  onChange={(align) => onChange({ align })}
                />
              </Line>
            )}
          </>
        )}
        {plain.includes(k) && (
          <input
            className="a2-input"
            aria-label={textName[k]}
            placeholder={textName[k]}
            value={sec.text}
            onChange={(e) => onChange({ text: e.target.value })}
          />
        )}
        {!noNote.includes(k) && (
          <input
            className="a2-input"
            aria-label={noteName[k] ?? "아래 작은 글"}
            placeholder={noteName[k] ?? "아래 작은 글"}
            value={sec.note}
            onChange={(e) => onChange({ note: e.target.value })}
          />
        )}
      </Group>

      {k === "image" && <ImageGroup sec={sec} onChange={onChange} setOpt={setOpt} />}

      {(shows.length > 0 || ["hbar", "barsText", "vbar", "radar", "list", "cards", "quad"].includes(k)) && (
        <Group title="모양">
          {["hbar", "barsText", "vbar", "radar", "list"].includes(k) && (
            <Line label={k === "list" ? "번호 색" : "색"}>
              <Swatches label="색" value={sec.opt.color ?? "navy"} ids={main} onChange={(color) => setOpt({ color })} />
            </Line>
          )}
          {shows.length > 0 && (
            <Line label="보이기">
              <span className="flex flex-wrap gap-x-3 gap-y-1">{shows}</span>
            </Line>
          )}
          {k === "list" && (
            <Line label="앞 표시">
              <Seg
                label="앞 표시"
                value={sec.opt.mark ?? "점"}
                items={(["번호", "점", "없음"] as const).map((v) => ({ v, label: v }))}
                onChange={(mark) => setOpt({ mark })}
              />
            </Line>
          )}
          {(k === "cards" || k === "quad") && (
            <Line label="한 줄에">
              <Seg
                label="한 줄에"
                value={sec.opt.per ?? 3}
                items={[1, 2, 3, 4].map((v) => ({ v, label: `${v}개` }))}
                onChange={(per) => setOpt({ per })}
              />
            </Line>
          )}
        </Group>
      )}

      {!first && items}

      <Group title="상자">
        <Seg
          label="상자"
          value={sec.box}
          items={boxes.map((b) => ({ v: b.id, label: b.label }))}
          onChange={(box) => onChange({ box })}
        />
      </Group>
    </div>
  );
}

function swap<T>(list: T[], a: number, b: number) {
  if (b < 0 || b >= list.length) return list;
  const out = [...list];
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}

function newRow(k: Kind, n: number): Row {
  const t = `항목 ${n + 1}`;
  if (k === "hbar" || k === "vbar") return { t, v: 5, max: 10 };
  if (k === "radar" || k === "barsText") return { t, v: 5, ref: 7 };
  if (k === "dots") return { t, v: 3, ref: 3 };
  if (k === "chips") return { t, a: "1,2,3" };
  return { t, d: "" };
}

function RowEdit({
  sec,
  ai,
  row,
  no,
  last,
  onChange,
  onRemove,
  onUp,
  onDown,
}: {
  sec: Sec;
  /** 이 항목의 글을 AI가 쓸지 고를 수 있다 */
  ai: boolean;
  row: Row;
  no: number;
  last: boolean;
  onChange: (row: Row) => void;
  onRemove: () => void;
  onUp: () => void;
  onDown: () => void;
}) {
  const k = sec.kind;
  const src = binds(sec) ? sourceOf(sec.src) : undefined;
  const by = String(row.by ?? BY_AI);
  const numeric = rowFields[k]!.some((f) => f.type === "num");
  const pickValue = (id: string) => {
    const v = src!.values.find((x) => x.id === id);
    const was = src!.values.find((x) => x.id === row.key);
    /* 이름을 따로 고쳐 쓴 항목은 그대로 둔다 */
    const own = row.t && row.t !== was?.t && !/^항목 \d+$/.test(String(row.t));
    onChange({ ...row, key: id, t: own ? row.t : v?.t });
  };
  return (
    <div className="grid gap-1.5 rounded-(--a2-radius) border border-(--a2-line) bg-(--a2-raised) p-2">
      <div className="flex items-center gap-1">
        <span className="a2-num a2-t-xs text-(--a2-ink-3)">{no}</span>
        <span className="mr-auto pl-1">
          {ai && (
            <select
              className="a2-select !h-7 !w-auto"
              aria-label={`${no}번 글`}
              value={by}
              onChange={(e) => onChange({ ...row, by: e.target.value === BY_AI ? undefined : e.target.value })}
            >
              {[BY_AI, BY_FIXED, ...(k === "item" ? ["학생 답안"] : [])].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
        </span>
        <button type="button" className="a2-btn a2-btn-sm !px-2" aria-label={`${no}번 위로`} disabled={no === 1} onClick={onUp}>
          ↑
        </button>
        <button type="button" className="a2-btn a2-btn-sm !px-2" aria-label={`${no}번 아래로`} disabled={last} onClick={onDown}>
          ↓
        </button>
        <button type="button" className="a2-btn a2-btn-sm" aria-label={`${no}번 빼기`} onClick={onRemove}>
          빼기
        </button>
      </div>
      {src && (
        <label className="grid gap-0.5">
          <span className="a2-t-xs text-(--a2-ink-3)">들어갈 값</span>
          <select
            className="a2-select"
            value={src.values.some((v) => v.id === row.key) ? String(row.key) : ""}
            style={src.values.some((v) => v.id === row.key) ? undefined : { borderColor: "var(--a2-danger)" }}
            onChange={(e) => pickValue(e.target.value)}
          >
            <option value="" disabled>
              고르세요
            </option>
            {src.values.map((v) => (
              <option key={v.id}>{v.id}</option>
            ))}
          </select>
        </label>
      )}
      <div className="grid grid-cols-6 gap-1.5">
        {rowFields[k]!.map((f) => {
          const sample =
            (src && isLive(k, f.k, f.type)) ||
            (ai && by === BY_AI && (f.type === "long" || (f.type === "text" && !["barsText", "item"].includes(k))));
          const wide = f.type === "long" || (k === "chips" && f.k !== "t");
          const span = wide
            ? "col-span-6"
            : f.type === "num" || (numeric && f.type === "text")
              ? "col-span-2"
              : f.type === "color"
                ? "col-span-6"
                : "col-span-3";
          return (
            <label key={f.k} className={`grid gap-0.5 ${span}`}>
              <span className="a2-t-xs text-(--a2-ink-3)">
                {sample && "예시 "}
                {f.label}
              </span>
              {f.type === "color" ? (
                <Swatches label={f.label} value={row.c as string} ids={soft} onChange={(c) => onChange({ ...row, c })} />
              ) : f.type === "long" ? (
                <textarea
                  className="a2-textarea !min-h-0"
                  rows={2}
                  value={row[f.k] ?? ""}
                  onChange={(e) => onChange({ ...row, [f.k]: e.target.value })}
                />
              ) : (
                <input
                  className="a2-input !px-1.5"
                  type={f.type === "num" ? "number" : "text"}
                  step="any"
                  value={row[f.k] ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...row,
                      [f.k]: f.type === "num" ? (e.target.value === "" ? undefined : Number(e.target.value)) : e.target.value,
                    })
                  }
                />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}

function TableGroup({ sec, onChange }: { sec: Sec; onChange: (change: Partial<Sec>) => void }) {
  const n = sec.cols.length;
  const src = sourceOf(sec.src);
  /* 칸마다 무엇으로 채우는지 — 모두 변하지 않는 표라면 고를 것이 없다 */
  const picks =
    sec.kind === "table" && (src || sec.mode === "AI")
      ? [BY_FIXED, ...(sec.mode === "AI" ? [BY_AI] : []), ...(src?.cols ?? [])]
      : null;
  const even = (c: number) => Array.from({ length: c }, () => Math.round(1000 / c) / 10);
  return (
    <Group
      title={`칸 · ${sec.cells.length}줄 ${n}칸`}
      right={
        <span className="flex gap-1">
          <button
            type="button"
            className="a2-btn a2-btn-sm"
            onClick={() => onChange({ cells: [...sec.cells, sec.cols.map((_, i) => (i ? "" : `항목 ${sec.cells.length + 1}`))] })}
          >
            ＋ 줄
          </button>
          <button
            type="button"
            className="a2-btn a2-btn-sm"
            disabled={n >= 8}
            onClick={() =>
              onChange({
                cols: [...sec.cols, `칸 ${n + 1}`],
                colBy: [...sec.colBy, sec.mode === "AI" ? BY_AI : BY_FIXED],
                widths: even(n + 1),
                cells: sec.cells.map((r) => [...r, ""]),
              })
            }
          >
            ＋ 칸
          </button>
        </span>
      }
    >
      <div className="max-h-72 overflow-auto rounded-(--a2-radius) border border-(--a2-line)">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10 bg-(--a2-thead)">
            <tr>
              {sec.cols.map((c, i) => (
                <th key={i} className="min-w-24 border-b border-(--a2-line) p-1 align-top">
                  <input
                    className="a2-input !h-7 !px-1.5 font-bold"
                    aria-label={`${i + 1}번째 칸 이름`}
                    value={c}
                    onChange={(e) => onChange({ cols: sec.cols.map((x, j) => (j === i ? e.target.value : x)) })}
                  />
                  {picks && (
                    <select
                      className="a2-select mt-1 !h-7 !w-28"
                      aria-label={`${c || i + 1} 칸에 들어갈 것`}
                      value={picks.includes(sec.colBy[i]) ? sec.colBy[i] : ""}
                      style={picks.includes(sec.colBy[i]) ? undefined : { borderColor: "var(--a2-danger)" }}
                      onChange={(e) => onChange({ colBy: sec.cols.map((_, j) => (j === i ? e.target.value : sec.colBy[j])) })}
                    >
                      <option value="" disabled>
                        고르세요
                      </option>
                      {picks.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  )}
                  <span className="mt-1 flex items-center gap-1">
                    {sec.kind === "table" && (
                      <>
                        <input
                          className="a2-input a2-mono !h-6 !w-12 !px-1"
                          type="number"
                          min={4}
                          max={96}
                          aria-label={`${c} 너비`}
                          value={Math.round(sec.widths[i] ?? 100 / n)}
                          onChange={(e) =>
                            onChange({
                              widths: sec.cols.map((_, j) => (j === i ? Number(e.target.value) : (sec.widths[j] ?? 100 / n))),
                            })
                          }
                        />
                        <span className="a2-t-xs text-(--a2-ink-3)">%</span>
                      </>
                    )}
                    {n > 1 && (
                      <button
                        type="button"
                        className="a2-t-xs ml-auto text-(--a2-ink-3) hover:text-(--a2-danger)"
                        aria-label={`${c || i + 1} 칸 빼기`}
                        onClick={() =>
                          onChange({
                            cols: sec.cols.filter((_, j) => j !== i),
                            colBy: sec.colBy.filter((_, j) => j !== i),
                            widths: even(n - 1),
                            cells: sec.cells.map((r) => r.filter((_, j) => j !== i)),
                          })
                        }
                      >
                        빼기
                      </button>
                    )}
                  </span>
                </th>
              ))}
              <th className="w-8 border-b border-(--a2-line)" />
            </tr>
          </thead>
          <tbody>
            {sec.cells.map((row, i) => (
              <tr key={i}>
                {row.map((c, j) => (
                  <td key={j} className="p-1">
                    <textarea
                      className="a2-textarea !min-h-0 !px-1.5 !py-1"
                      rows={c.includes("\n") ? 2 : 1}
                      aria-label={`${i + 1}줄 ${j + 1}칸`}
                      value={c}
                      onChange={(e) =>
                        onChange({
                          cells: sec.cells.map((r, a) => (a === i ? r.map((x, b) => (b === j ? e.target.value : x)) : r)),
                        })
                      }
                    />
                  </td>
                ))}
                <td className="px-1 text-center">
                  <button
                    type="button"
                    className="a2-t-xs text-(--a2-ink-3) hover:text-(--a2-danger)"
                    aria-label={`${i + 1}줄 빼기`}
                    onClick={() => onChange({ cells: sec.cells.filter((_, a) => a !== i) })}
                  >
                    빼기
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="a2-hint">
        {picks && "「변하지 않음」이 아닌 칸의 글은 예시입니다. "}
        {sec.kind === "heat" ? "칸에는 5/5처럼 적습니다." : "꼬리표는 [[성취]], 굵은 글은 **글**로 적습니다."}
      </p>
    </Group>
  );
}

function ImageGroup({
  sec,
  onChange,
  setOpt,
}: {
  sec: Sec;
  onChange: (change: Partial<Sec>) => void;
  setOpt: (o: Partial<Opt>) => void;
}) {
  return (
    <Group title="이미지">
      <Line label="파일">
        <label className="a2-btn a2-btn-sm cursor-pointer">
          {sec.img ? "바꾸기" : "파일 고르기"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onChange({ img: URL.createObjectURL(f) });
            }}
          />
        </label>
        {sec.img && (
          <button type="button" className="a2-btn a2-btn-sm" onClick={() => onChange({ img: "" })}>
            지우기
          </button>
        )}
      </Line>
      <Line label="맞춤">
        <Seg
          label="맞춤"
          value={sec.opt.fit ?? "맞추기"}
          items={[
            { v: "맞추기", label: "전체 보이기" },
            { v: "채우기", label: "꽉 채우기" },
          ]}
          onChange={(fit) => setOpt({ fit })}
        />
      </Line>
    </Group>
  );
}
