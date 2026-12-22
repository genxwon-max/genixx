import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { designPathsOf, findDesign } from "@/lib/designScreens";
import PayProducts from "@/components/design/screens/PayProducts";
import ProductCatalog from "@/components/design/screens/ProductCatalog";
import StudentTicketApply from "@/components/design/screens/StudentTicketApply";
import "@/app/(admin2)/admin2.css";

/** 디자인 보기 20 (/design20/…) — /design11/[...path]와 같은 일을 한다. 주소는 lib/designScreens.ts가 정한다. */
const mono = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

const screens: Record<string, React.ComponentType<{ state: string }>> = {
  "pay-products": PayProducts,
  "student-ticket-apply": StudentTicketApply,
  "product-catalog": ProductCatalog,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return designPathsOf("design20").map((path) => ({ path }));
}

export async function generateMetadata({ params }: PageProps<"/design20/[...path]">): Promise<Metadata> {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design20");
  return { title: hit ? `${hit.screen.name} · ${hit.state.name}` : "디자인", robots: { index: false, follow: false } };
}

export default async function Design20Page({ params }: PageProps<"/design20/[...path]">) {
  const { path } = await params;
  const hit = findDesign(path.join("/"), "design20");
  const Screen = hit ? screens[hit.screen.id] : undefined;
  if (!hit || !Screen) notFound();
  const body = <Screen key={hit.state.slug} state={hit.state.slug} />;
  return hit.screen.zone === "admin2" ? <div className={`a2 ${mono.variable}`}>{body}</div> : body;
}
