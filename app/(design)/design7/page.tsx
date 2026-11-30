import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { hrefOf, phases, shotOf, steps } from "@/components/design7/steps";

export const metadata: Metadata = {
  title: "학부모 진입 안내",
  robots: { index: false, follow: false },
};

/**
 * /design7 — 학부모가 처음 들어와 학생 접속코드를 받기까지(2026-11-30 사용자 요청). 여기는 화면 목록이고,
 * 화면마다 주소가 하나씩 있다(/design7/parent/…). 설명은 components/design7/steps.ts에 있다.
 */
export default function Design7Page() {
  return (
    <div className="d4-container pb-24 pt-10 text-slate-900 lg:pt-14">
      <h1 className="text-[30px] font-black tracking-[-0.03em] text-[#0f1f4b] sm:text-[38px]">
        처음 오신 학부모님, 이렇게 시작합니다
      </h1>
      <p className="mt-3 max-w-[42rem] text-[16px] leading-[1.75] text-slate-600">
        사이트에 들어와 가입하고, 아이를 등록해 학생 접속코드를 받기까지 화면 {steps.length}개를 차례로 보여
        드립니다. 화면을 누르면 캡처와 설명이 나옵니다. 캡처에 붙은 번호는 설명의 번호와 같습니다.
      </p>
      <Link
        href={hrefOf(steps[0].shot)}
        className="mt-6 inline-block rounded-lg bg-[#2457e6] px-6 py-3.5 text-[15px] font-bold text-white hover:bg-[#1c45c4]"
      >
        처음부터 보기
      </Link>
      <Link
        href="/design4/community/notice/NT-parent-guide"
        className="ml-2.5 mt-6 inline-block rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-[15px] font-bold hover:border-slate-500"
      >
        공지에서 한 번에 보기
      </Link>

      {phases.map((p) => (
        <section key={p.id} className="mt-14">
          <h2 className="border-b-2 border-[#0f1f4b] pb-2 text-[18px] font-black tracking-tight text-[#0f1f4b]">
            {p.name}
          </h2>
          <ol className="mt-6 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {p.steps.map((s) => {
              const { width, height } = shotOf(s.shot);
              return (
                <li key={s.shot}>
                  <Link href={hrefOf(s.shot)} className="group block">
                    <span className="block aspect-[4/3] overflow-hidden rounded-lg border border-slate-300 bg-[#f3f6fb] group-hover:border-[#2457e6]">
                      <Image
                        src={`/design7/${s.shot}.webp`}
                        alt=""
                        width={width * 1.5}
                        height={height * 1.5}
                        unoptimized
                        className="h-full w-full object-cover object-top"
                      />
                    </span>
                    <span className="mt-3 block text-[16.5px] font-bold leading-snug group-hover:text-[#2457e6]">
                      <span className="mr-1.5 tabular-nums text-[#2457e6]">{steps.indexOf(s) + 1}</span>
                      {s.title}
                    </span>
                    <span className="mt-1 block text-[14px] leading-[1.65] text-slate-600">{s.lead}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
