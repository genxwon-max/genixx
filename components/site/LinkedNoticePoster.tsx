"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { Notice } from "@/lib/contentStore";

export function hasLinkedPoster(notice: Notice): notice is Notice & { poster: string } {
  return !!notice.poster && /^\/(?![\/\\])/.test(notice.popupLink);
}

export default function LinkedNoticePoster({
  notice,
  onClick,
}: {
  notice: Notice & { poster: string };
  onClick?: () => void;
}) {
  /* 공개 사이트 시안(/design4) 안에서는 회원가입도 시안의 화면으로 — 시안에서 실제 화면으로 빠지지 않게 */
  const inDesign4 = usePathname().startsWith("/design4");
  const href = inDesign4 && notice.popupLink.startsWith("/signup") ? `/design4${notice.popupLink}` : notice.popupLink;
  return (
    <Link href={href} onClick={onClick} className="block">
      <Image src={notice.poster} alt={notice.title + " — " + notice.popupLinkLabel}
        width={779} height={781} unoptimized className="mx-auto h-auto max-h-[64svh] w-auto max-w-full object-contain" />
    </Link>
  );
}
