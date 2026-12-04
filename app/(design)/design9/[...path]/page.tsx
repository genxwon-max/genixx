import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { designPathsOf, findDesign } from "@/lib/designScreens";
import GradingLowConf from "@/components/design/screens/GradingLowConf";
import ReportTwoEditions from "@/components/design/screens/ReportTwoEditions";
import ReflectThree from "@/components/design/screens/ReflectThree";
import { CoverDesign } from "@/components/design/screens/CoverDraft";
import TemplateTypes from "@/components/design/screens/TemplateTypes";
import ParentCodeStart from "@/components/design/screens/ParentCodeStart";
import "@/app/(admin2)/admin2.css";

/**
 * 디자인 보기 9 (/design9/…) — /design8/[...path]와 같은 일을 한다. 주소를 받아 그 화면 컴포넌트에
 * 상태를 넘긴다. 어떤 주소가 어느 화면인지는 lib/designScreens.ts(area: "design9")가 정한다.
 */
const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const screens: Record<string, React.ComponentType<{ state: string }>> = {
  "grading-lowconf": GradingLowConf,
  "report-editions": ReportTwoEditions,
  "cbt-reflect-three": ReflectThree,
  "cbt-cover-area": CoverDesign,
  "template-types": TemplateTypes,
  "parent-code-start": ParentCodeStart,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return designPathsOf("design9").map((path) => ({ path }));
}

export async function generateMetadata({
  params,
}: PageProps<"/design9/[...path]">): Promise<Metadata> {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design9");
  return {
    title: hit ? `${hit.screen.name} · ${hit.state.name}` : "디자인",
    robots: { index: false, follow: false },
  };
}

export default async function Design9Page({ params }: PageProps<"/design9/[...path]">) {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design9");
  const Screen = hit ? screens[hit.screen.id] : undefined;
  if (!hit || !Screen) notFound();

  const body = <Screen state={hit.state.slug} />;
  return hit.screen.zone === "admin2" ? <div className={`a2 ${mono.variable}`}>{body}</div> : body;
}
