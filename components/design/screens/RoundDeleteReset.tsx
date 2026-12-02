"use client";

import { useEffect } from "react";
import { remember } from "./roundDeleteSample";

/** 목록(/design8)으로 돌아오면 지워 본 회차를 되돌린다 — 어느 주소를 열어도 처음 모습이어야 한다 */
export default function RoundDeleteReset() {
  useEffect(() => remember([]), []);
  return null;
}
