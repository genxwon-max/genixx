import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { designPathsOf, findDesign } from "@/lib/designScreens";
import NoticeThumb from "@/components/design/screens/NoticeThumb";
import InquiryKakao from "@/components/design/screens/InquiryKakao";
import MathSymbolCbt from "@/components/design/screens/MathSymbolCbt";
import FinalSurveyEmail from "@/components/design/screens/FinalSurveyEmail";
import ReportFullLink from "@/components/design/screens/ReportFullLink";
import { StudentAnswersReport } from "@/components/design/screens/StudentAnswerKey";
import "@/app/(admin2)/admin2.css";

/**
 * 디자인 보기 11 (/design11/…) — /design10/[...path]와 같은 일을 한다. 주소를 받아 그 화면 컴포넌트에
 * 상태를 넘긴다. 어떤 주소가 어느 화면인지는 lib/designScreens.ts(area: "design11")가 정한다.
 */
const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const screens: Record<string, React.ComponentType<{ state: string }>> = {
  "notice-thumb": NoticeThumb,
  "inquiry-kakao": InquiryKakao,
  "cbt-math-symbol": MathSymbolCbt,
  "final-survey-email": FinalSurveyEmail,
  "answers-report-link": StudentAnswersReport,
  "report-full-link": ReportFullLink,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return designPathsOf("design11").map((path) => ({ path }));
}

export async function generateMetadata({
  params,
}: PageProps<"/design11/[...path]">): Promise<Metadata> {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design11");
  return {
    title: hit ? `${hit.screen.name} · ${hit.state.name}` : "디자인",
    robots: { index: false, follow: false },
  };
}

export default async function Design11Page({ params }: PageProps<"/design11/[...path]">) {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design11");
  const Screen = hit ? screens[hit.screen.id] : undefined;
  if (!hit || !Screen) notFound();

  const body = <Screen state={hit.state.slug} />;
  return hit.screen.zone === "admin2" ? <div className={`a2 ${mono.variable}`}>{body}</div> : body;
}
