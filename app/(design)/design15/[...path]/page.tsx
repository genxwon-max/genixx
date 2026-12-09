import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { designPathsOf, findDesign } from "@/lib/designScreens";
import ChildDirectDialog from "@/components/design/screens/ChildDirectDialog";
import FinalAfter from "@/components/design/screens/FinalAfter";
import ResultWait from "@/components/design/screens/ResultWait";
import ResumeFirst from "@/components/design/screens/ResumeFirst";
import StudentColumns from "@/components/design/screens/StudentColumns";

/**
 * 디자인 보기 15 (/design15/…) — /design12/[...path]와 같은 일을 한다. 주소를 받아 그 화면 컴포넌트에
 * 상태를 넘긴다. 어떤 주소가 어느 화면인지는 lib/designScreens.ts(area: "design15")가 정한다.
 */
const screens: Record<string, React.ComponentType<{ state: string }>> = {
  "child-direct-dialog": ChildDirectDialog,
  "final-after": FinalAfter,
  "result-wait": ResultWait,
  "resume-first": ResumeFirst,
  "student-columns": StudentColumns,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return designPathsOf("design15").map((path) => ({ path }));
}

export async function generateMetadata({
  params,
}: PageProps<"/design15/[...path]">): Promise<Metadata> {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design15");
  return {
    title: hit ? `${hit.screen.name} · ${hit.state.name}` : "디자인",
    robots: { index: false, follow: false },
  };
}

export default async function Design15Page({ params }: PageProps<"/design15/[...path]">) {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design15");
  const Screen = hit ? screens[hit.screen.id] : undefined;
  if (!hit || !Screen) notFound();
  return <Screen state={hit.state.slug} />;
}
