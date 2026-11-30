import Header4 from "@/components/design4/Header4";
import Footer4 from "@/components/design4/Footer4";
import "../design4/design4.css";

/**
 * /design7 껍데기 — 공개 홈페이지(mojai.kr, 시안은 /design4)와 같은 머리띠 · 푸터를 두른다
 * (2026-11-30 사용자 요청 「header도 원래 홈페이지 header처럼」).
 */
export default function Design7Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="d4 flex min-h-full flex-1 flex-col">
      <Header4 />
      <main className="flex-1">{children}</main>
      <Footer4 />
    </div>
  );
}
