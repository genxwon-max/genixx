import type { Metadata } from "next";
import { Gowun_Batang, IBM_Plex_Mono, Nanum_Gothic, Nanum_Myeongjo, Noto_Sans_KR } from "next/font/google";
import { notFound } from "next/navigation";
import { designPathsOf, findDesign } from "@/lib/designScreens";
import { templates } from "@/components/design/screens/reportSections";
import ReportAiPrompt from "@/components/design/screens/ReportAiPrompt";
import ReportBuilder from "@/components/design/screens/ReportBuilder";
import ReportPages from "@/components/design/screens/ReportPages";
import SectionTemplates from "@/components/design/screens/SectionTemplates";
import SettingsAlerts from "@/components/design/screens/SettingsAlerts";
import "@/app/(admin2)/admin2.css";

/**
 * 디자인 보기 16 (/design16/…) — /design12/[...path]와 같은 일을 한다. 다른 점은 둘이다.
 *   리포트에서 고를 수 있는 글꼴 넷을 여기서 싣는다(--rp-…).
 *   섹션 템플릿은 수가 많아 목록에는 종류마다 하나만 적고, 나머지 주소는 여기서 바로 연다.
 */
const mono = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });
const gothic = Nanum_Gothic({ variable: "--rp-gothic", weight: ["400", "700"], preload: false, display: "swap" });
const myeongjo = Nanum_Myeongjo({ variable: "--rp-myeongjo", weight: ["400", "700"], preload: false, display: "swap" });
const noto = Noto_Sans_KR({ variable: "--rp-noto", preload: false, display: "swap" });
const batang = Gowun_Batang({ variable: "--rp-batang", weight: ["400", "700"], preload: false, display: "swap" });
const fontVars = [mono, gothic, myeongjo, noto, batang].map((f) => f.variable).join(" ");

const TEMPLATES = "admin2/reports/templates/";

const screens: Record<string, React.ComponentType<{ state: string }>> = {
  "section-templates": SectionTemplates,
  "report-builder": ReportBuilder,
  "report-ai-prompt": ReportAiPrompt,
  "settings-alerts": SettingsAlerts,
};

export const dynamicParams = false;

export function generateStaticParams() {
  const listed = designPathsOf("design16").map((p) => p.join("/"));
  const all = new Set([...listed, ...templates.map((t) => TEMPLATES + t.id)]);
  return [...all].map((p) => ({ path: p.split("/") }));
}

/** 주소 → 화면 열쇠 · 상태 · 이름 */
function hitOf(path: string) {
  const hit = findDesign(path, "design16");
  if (hit) return { id: hit.screen.id, state: hit.state.slug, title: `${hit.screen.name} · ${hit.state.name}` };
  const tpl = path.startsWith(TEMPLATES) && templates.find((t) => t.id === path.slice(TEMPLATES.length));
  return tpl ? { id: "section-templates", state: tpl.id, title: `해석 템플릿 · ${tpl.name}` } : null;
}

export async function generateMetadata({ params }: PageProps<"/design16/[...path]">): Promise<Metadata> {
  const { path } = await params;
  return { title: hitOf(path.join("/"))?.title ?? "디자인", robots: { index: false, follow: false } };
}

export default async function Design16Page({ params }: PageProps<"/design16/[...path]">) {
  const { path } = await params;
  const hit = hitOf(path.join("/"));
  if (!hit) notFound();
  const Screen = hit.state.startsWith("preview") ? ReportPages : screens[hit.id];
  return (
    <div className={`a2 ${fontVars}`}>
      <Screen key={hit.state} state={hit.state} />
    </div>
  );
}
