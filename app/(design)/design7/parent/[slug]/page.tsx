import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Rail from "@/components/design7/Rail";
import StepView from "@/components/design7/StepView";
import { hrefOf, phases, slugOf, steps } from "@/components/design7/steps";

/**
 * /design7/parent/… — 학부모 진입 안내의 화면 하나(2026-11-30 사용자 요청 「디자인 5처럼 하나씩 들어가서」).
 * 캡처와 설명을 하나씩 두고 이전 · 다음으로 넘긴다. 캡처는 scripts/capture-design7.mjs로 다시 뜬다.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return steps.map((s) => ({ slug: slugOf(s.shot) }));
}

const indexOf = (slug: string) => steps.findIndex((s) => slugOf(s.shot) === slug);

export async function generateMetadata({ params }: PageProps<"/design7/parent/[slug]">): Promise<Metadata> {
  const at = indexOf((await params).slug);
  return {
    title: at < 0 ? "학부모 진입 안내" : steps[at].title,
    robots: { index: false, follow: false },
  };
}

export default async function Design7StepPage({ params }: PageProps<"/design7/parent/[slug]">) {
  const at = indexOf((await params).slug);
  if (at < 0) notFound();
  const step = steps[at];
  const prev = steps[at - 1];
  const next = steps[at + 1];
  const phase = phases.find((p) => p.steps.includes(step))!;

  return (
    <div className="d4-container grid gap-x-12 pb-20 pt-10 text-slate-900 lg:grid-cols-[12.5rem_minmax(0,1fr)]">
      <div className="min-w-0 lg:col-start-2 lg:row-start-1">
        <p className="mb-6 flex items-baseline justify-between gap-4 border-b-2 border-[#0f1f4b] pb-2">
          <span className="text-[18px] font-black tracking-tight text-[#0f1f4b]">{phase.name}</span>
          <span className="text-[14px] tabular-nums text-slate-500">
            <b className="text-slate-900">{at + 1}</b> / {steps.length}
          </span>
        </p>

        <StepView step={step} />

        <nav
          aria-label="이전 · 다음 화면"
          className="mt-12 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between"
        >
          <Link
            href={prev ? hrefOf(prev.shot) : "/design7"}
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-center text-[15px] font-bold hover:border-slate-500"
          >
            {prev ? `이전: ${prev.title}` : "화면 목록"}
          </Link>
          <Link
            href={next ? hrefOf(next.shot) : "/design7"}
            className="rounded-lg bg-[#2457e6] px-5 py-3 text-center text-[15px] font-bold text-white hover:bg-[#1c45c4]"
          >
            {next ? `다음: ${next.title}` : "화면 목록으로"}
          </Link>
        </nav>
      </div>

      <aside className="mt-14 lg:col-start-1 lg:row-start-1 lg:mt-0">
        <Link href="/design7" className="mb-5 block text-[14px] font-bold text-slate-600 hover:text-slate-900">
          화면 목록
        </Link>
        <Rail now={step.shot} />
      </aside>
    </div>
  );
}
