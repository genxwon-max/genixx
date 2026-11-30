import Link from "next/link";
import { hrefOf, phases, type ShotId } from "./steps";

/** 왼쪽에 서는 차례 — 지금 보고 있는 화면을 짚는다. 좁은 화면에서는 본문 아래에 편다 */
export default function Rail({ now }: { now: ShotId }) {
  return (
    <nav aria-label="화면 차례" className="lg:sticky lg:top-10 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto">
      {phases.map((p) => (
        <div key={p.id} className="mb-5">
          <p className="text-[13px] font-bold text-slate-900">{p.name}</p>
          <ol className="mt-1.5 border-l border-slate-200">
            {p.steps.map((s) => {
              const on = s.shot === now;
              return (
                <li key={s.shot}>
                  <Link
                    href={hrefOf(s.shot)}
                    aria-current={on ? "page" : undefined}
                    className={`-ml-px block border-l-2 py-1.5 pl-3 text-[13px] leading-snug ${
                      on
                        ? "border-[#2457e6] font-bold text-[#2457e6]"
                        : "border-transparent text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {s.title}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </nav>
  );
}
