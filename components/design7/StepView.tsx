import Image from "next/image";
import Link from "next/link";
import { shotOf, type Step } from "./steps";

/** 화면 하나 — 캡처(번호 표시)와 설명 */
export default function StepView({ step }: { step: Step }) {
  const n = step.shot.slice(0, 2);
  const { width, height, spots } = shotOf(step.shot);
  /* 폭이 넓은 캡처는 위아래로, 폼처럼 좁은 캡처는 좌우로 세운다 */
  const wide = width > 1000;

  return (
    <article>
      <div className={wide ? "grid gap-6" : "grid items-start gap-x-10 gap-y-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr]"}>
        <div className={wide ? "" : "xl:col-start-2"}>
          <h1 className="text-[26px] font-bold leading-snug tracking-tight">
            <span className="mr-2 tabular-nums text-[#2457e6]">{Number(n)}</span>
            {step.title}
          </h1>
          <p className="mt-2 max-w-[40rem] text-[15.5px] leading-[1.75] text-slate-600">{step.lead}</p>
        </div>

        <figure
          className={`mx-auto w-full ${wide ? "" : "xl:col-start-1 xl:row-span-2 xl:row-start-1"}`}
          style={{ maxWidth: width }}
        >
          <div className="relative overflow-hidden rounded-lg border border-slate-300">
            <Image
              src={`/design7/${step.shot}.webp`}
              alt={`${step.title} — ${step.path} 화면 캡처`}
              width={width * 1.5}
              height={height * 1.5}
              /* 이미 잘라 줄인 webp라 다시 줄이지 않는다 — 최적화 캐시가 끼면 다시 뜬 캡처가 바로 서지 않는다 */
              unoptimized
              preload
              className="block h-auto w-full"
            />
            {spots.map((m, k) => (
              <span
                key={step.points[k].label}
                aria-hidden
                className="absolute rounded-md border-2 border-[#e5352b]"
                style={{
                  left: `calc(${m.x}% - 4px)`,
                  top: `calc(${m.y}% - 4px)`,
                  width: `calc(${m.w}% + 8px)`,
                  height: `calc(${m.h}% + 8px)`,
                }}
              >
                <Num n={k + 1} className="absolute -left-5 top-1/2 -translate-y-1/2" />
              </span>
            ))}
          </div>
          <figcaption className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] text-slate-500">
            <span className="font-mono">{step.path}</span>
            <a
              href={`/design7/${step.shot}.webp`}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-slate-900"
            >
              캡처 크게 보기
            </a>
          </figcaption>
        </figure>

        <Points step={step} columns={wide} />
      </div>
    </article>
  );
}

function Points({ step, columns = false }: { step: Step; columns?: boolean }) {
  return (
    <div className={columns ? "" : "xl:col-start-2"}>
      <ol className={`grid gap-x-8 gap-y-3.5 ${columns ? "sm:grid-cols-2 xl:grid-cols-3" : ""}`}>
        {step.points.map((p, k) => (
          <li key={p.label} className="flex gap-2.5 text-[14.5px] leading-[1.65]">
            <Num n={k + 1} className="mt-0.5" />
            <span className="min-w-0">
              <b className="block">{p.label}</b>
              <span className="text-slate-600">{p.text}</span>
            </span>
          </li>
        ))}
      </ol>
      {step.note && (
        <p className="mt-4 rounded-lg bg-slate-100 px-4 py-3 text-[14px] leading-[1.7] text-slate-700">{step.note}</p>
      )}
      <p className="mt-4 text-[14.5px] text-slate-600">
        다음 화면: <b className="text-slate-900">{step.next}</b>
      </p>
      {step.file && (
        <a
          href={step.file.href}
          download
          className="mt-4 inline-block rounded-lg border border-slate-300 px-4 py-2.5 text-[14px] font-bold hover:border-slate-500"
        >
          {step.file.label}
        </a>
      )}
      {step.shot === "13-code" && (
        <Link
          href="/design4/login/student"
          className="mt-4 inline-block rounded-lg bg-[#2457e6] px-5 py-3 text-[15px] font-bold text-white hover:bg-[#1c45c4]"
        >
          학생 접속코드 입력 화면 보기
        </Link>
      )}
    </div>
  );
}

function Num({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span
      className={`grid size-6 shrink-0 place-items-center rounded-full bg-[#e5352b] text-[13px] font-bold tabular-nums text-white ${className}`}
    >
      {n}
    </span>
  );
}
