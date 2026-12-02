import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { designPathsOf, findDesign } from "@/lib/designScreens";
import { RoundDeleteDetail, RoundDeleteList } from "@/components/design/screens/RoundDelete";
import { AuthoringDates, BankDates } from "@/components/design/screens/ItemDates";
import ReviewCheck from "@/components/design/screens/ReviewCheck";
import StandardCodes from "@/components/design/screens/StandardCodes";
import ChildManage from "@/components/design/screens/ChildManage";
import ChildDirect from "@/components/design/screens/ChildDirect";
import StudentApplyTaste from "@/components/design/screens/StudentApplyTaste";
import PayDirect from "@/components/design/screens/PayDirect";
import "@/app/(admin2)/admin2.css";

/**
 * 디자인 보기 8 (/design8/…) — /design2/[...path]와 같은 일을 한다. 주소를 받아 그 화면 컴포넌트에
 * 상태를 넘긴다. 어떤 주소가 어느 화면인지는 lib/designScreens.ts(area: "design8")가 정한다.
 */
const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const screens: Record<string, React.ComponentType<{ state: string }>> = {
  "round-delete-list": RoundDeleteList,
  "round-delete-detail": RoundDeleteDetail,
  "review-check": ReviewCheck,
  "authoring-dates": AuthoringDates,
  "bank-dates": BankDates,
  "standard-codes": StandardCodes,
  "child-manage": ChildManage,
  "child-direct": ChildDirect,
  "student-apply-taste": StudentApplyTaste,
  "pay-direct": PayDirect,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return designPathsOf("design8").map((path) => ({ path }));
}

export async function generateMetadata({
  params,
}: PageProps<"/design8/[...path]">): Promise<Metadata> {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design8");
  return {
    title: hit ? `${hit.screen.name} · ${hit.state.name}` : "디자인",
    robots: { index: false, follow: false },
  };
}

export default async function Design8Page({ params }: PageProps<"/design8/[...path]">) {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design8");
  const Screen = hit ? screens[hit.screen.id] : undefined;
  if (!hit || !Screen) notFound();

  const body = <Screen state={hit.state.slug} />;
  return hit.screen.zone === "admin2" ? <div className={`a2 ${mono.variable}`}>{body}</div> : body;
}
