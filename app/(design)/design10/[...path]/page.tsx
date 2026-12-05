import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { designPathsOf, findDesign } from "@/lib/designScreens";
import ItemVoice from "@/components/design/screens/ItemVoice";
import VoiceCbt from "@/components/design/screens/VoiceCbt";
import GuardCbt from "@/components/design/screens/GuardCbt";
import ItemBankDelete from "@/components/design/screens/ItemBankDelete";
import GradingHigh from "@/components/design/screens/GradingHigh";
import "@/app/(admin2)/admin2.css";

/**
 * 디자인 보기 10 (/design10/…) — /design9/[...path]와 같은 일을 한다. 주소를 받아 그 화면 컴포넌트에
 * 상태를 넘긴다. 어떤 주소가 어느 화면인지는 lib/designScreens.ts(area: "design10")가 정한다.
 */
const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const screens: Record<string, React.ComponentType<{ state: string }>> = {
  "item-voice": ItemVoice,
  "cbt-voice": VoiceCbt,
  "cbt-guard": GuardCbt,
  "bank-delete": ItemBankDelete,
  "grading-high": GradingHigh,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return designPathsOf("design10").map((path) => ({ path }));
}

export async function generateMetadata({
  params,
}: PageProps<"/design10/[...path]">): Promise<Metadata> {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design10");
  return {
    title: hit ? `${hit.screen.name} · ${hit.state.name}` : "디자인",
    robots: { index: false, follow: false },
  };
}

export default async function Design10Page({ params }: PageProps<"/design10/[...path]">) {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design10");
  const Screen = hit ? screens[hit.screen.id] : undefined;
  if (!hit || !Screen) notFound();

  const body = <Screen state={hit.state.slug} />;
  return hit.screen.zone === "admin2" ? <div className={`a2 ${mono.variable}`}>{body}</div> : body;
}
