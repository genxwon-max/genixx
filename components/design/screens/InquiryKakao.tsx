import InquiryForm from "@/components/InquiryForm";
import Header4 from "@/components/design4/Header4";
import Footer4 from "@/components/design4/Footer4";
import Frame4 from "@/components/design4/Frame4";
import SubHero from "@/components/design4/site/SubHero";
import { company } from "@/lib/site";
import "@/app/(design)/design4/design4.css";

/**
 * 1:1 문의 · 카카오톡 채널 「제닉스」(실제 주소 /support/inquiry) — 디자인 11(2026-12-07 요청).
 *
 * 공개 사이트(design4 모양)의 1:1 문의에 카카오톡 채널을 더했다.
 *   오른쪽 칸   이메일 아래에 「카카오톡 문의」 — 노란 단추(누르면 채널이 새 탭으로) · QR(PC에서 휴대폰으로 찍어 연다)
 *   푸터        오른쪽 빈자리에 같은 QR과 「카카오톡 채널 제닉스」
 *
 * 채널 주소와 QR은 사용자가 준 것이다(qrcode.zip → public/design11/kakao-channel-qr.png).
 */

export const KAKAO_CHANNEL = "http://pf.kakao.com/_LWhxeX";
const QR = "/design11/kakao-channel-qr.png";
/** 카카오톡 · 고객센터 답변 시간 — 2026-12-07 사용자 요청(평일 10시 ~ 17시) */
const HOURS = "평일 10:00 ~ 17:00";

function Bubble({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M12 3C6.48 3 2 6.54 2 10.9c0 2.8 1.86 5.27 4.66 6.67l-.95 3.48c-.08.3.26.54.52.37l4.13-2.74c.54.06 1.08.1 1.64.1 5.52 0 10-3.54 10-7.88S17.52 3 12 3Z"
      />
    </svg>
  );
}

/** 오른쪽 칸의 카카오톡 문의 */
function KakaoCard() {
  return (
    <div className="border-t border-brand-100 py-4">
      <p className="type-meta text-slate-500">카카오톡 문의</p>
      <a
        href={KAKAO_CHANNEL}
        target="_blank"
        rel="noreferrer"
        className="mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FEE500] text-[14.5px] font-bold text-[#191919] hover:brightness-95"
      >
        <Bubble className="h-5 w-5" />
        카카오톡으로 문의하기
      </a>
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={QR} alt="카카오톡 채널 제닉스 QR 코드" className="h-[88px] w-[88px] shrink-0" />
        <p className="text-[12.5px] leading-relaxed text-slate-600">
          <b className="block text-[13.5px] text-slate-900">채널 「제닉스」</b>
          휴대폰 카메라로 찍으면
          <br />
          채널이 바로 열립니다.
        </p>
      </div>
      <p className="type-meta mt-2 text-slate-500">{HOURS} 답변</p>
    </div>
  );
}

/** 푸터 오른쪽 자리 */
function FooterQr() {
  return (
    <a
      href={KAKAO_CHANNEL}
      target="_blank"
      rel="noreferrer"
      className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 hover:bg-white/10"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={QR} alt="카카오톡 채널 제닉스 QR 코드" className="h-[84px] w-[84px] rounded-md bg-white p-1" />
      <span className="grid gap-1">
        <span className="flex items-center gap-1.5 text-[14px] font-bold text-white">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#FEE500] text-[#191919]">
            <Bubble className="h-3 w-3" />
          </span>
          카카오톡 채널 제닉스
        </span>
        <span className="text-[12.5px] text-slate-400">
          QR을 찍거나 눌러서
          <br />
          카카오톡으로 문의하세요
          <br />
          {HOURS}
        </span>
      </span>
    </a>
  );
}

export default function InquiryKakao() {
  return (
    <div className="d4 flex min-h-full flex-1 flex-col">
      <Header4 />
      <main className="flex-1">
        <Frame4 at="/support/inquiry">
          <SubHero
            title="1:1 문의"
            lead="영업일 기준 1~2일 안에 답변드립니다. 회원이 아니어도 이메일 인증만으로 접수할 수 있습니다. 카카오톡 채널로도 문의할 수 있습니다."
          />
          <section>
            <div className="grid gap-8 xl:grid-cols-[1fr_280px]">
              <div>
                <InquiryForm
                  categories={[
                    "진단 내용 문의",
                    "응시 중 오류 신고",
                    "결과 해석 문의",
                    "개인정보·동의 관련",
                    "결제·환불 문의",
                    "기타",
                  ]}
                  orgLabel="소속 (선택)"
                />
              </div>

              <aside>
                <dl className="border-b border-brand-100">
                  <div className="border-t border-brand-100 py-4">
                    <dt className="type-meta text-slate-500">이메일</dt>
                    <dd>
                      <a href={`mailto:${company.email}`} className="type-h4 mt-1 block font-bold text-brand-900">
                        {company.email}
                      </a>
                      <p className="type-meta mt-1 text-slate-500">24시간 접수 · 순차 답변</p>
                    </dd>
                  </div>
                  <KakaoCard />
                </dl>
                <p className="type-meta mt-6 border-l-[3px] border-brand-300 pl-4 text-slate-600">
                  <b className="font-bold text-brand-900">응시 중 오류인가요?</b> 회차·과목·문항 번호를 함께 적어
                  주시면 훨씬 빠르게 확인할 수 있습니다.
                </p>
              </aside>
            </div>
          </section>
        </Frame4>
      </main>
      <Footer4 side={<FooterQr />} />
    </div>
  );
}
