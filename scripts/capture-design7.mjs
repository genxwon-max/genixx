/**
 * /design7 학부모 진입 안내에 쓰는 화면 캡처를 다시 뜬다.
 *
 *   npm run dev  (3000번)
 *   node scripts/capture-design7.mjs
 *
 * 새 브라우저로 /design4/home에 들어가 회원가입 → 로그인 → 학생 등록 → 접속코드까지 실제로 눌러 간다.
 * 주소를 바로 열지 않고 화면의 단추를 누르므로, 길이 끊기면 여기서 멈춘다.
 *
 *   public/design7/*.webp           화면 캡처(1280 × 900 화면에서 읽을 자리만 잘라 1.5배로)
 *   public/notice/parent-guide/*.webp  같은 캡처에 번호를 새긴 것(공지 글 본문용 — 본문 HTML은 번호를 얹지 못한다)
 *   components/design7/marks.json   번호 표시를 얹을 자리(잘라 낸 캡처에 대한 백분율)와 캡처 크기
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3000";
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9377;
const W = 1280;
const H = 900;
const OUT = "public/design7";
const NOTICE = "public/notice/parent-guide";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync(OUT, { recursive: true });
mkdirSync(NOTICE, { recursive: true });
mkdirSync("components/design7", { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "d7-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--hide-scrollbars",
  "--lang=ko-KR",
  "about:blank",
]);

let page;
for (let i = 0; i < 60 && !page; i += 1) {
  await sleep(250);
  page = await fetch(`http://127.0.0.1:${PORT}/json`)
    .then((r) => r.json())
    .then((l) => l.find((t) => t.type === "page"))
    .catch(() => null);
}
if (!page) throw new Error("브라우저를 열지 못했습니다");

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let seq = 0;
const wait = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (!m.id) return;
  const { ok, no } = wait.get(m.id);
  wait.delete(m.id);
  if (m.error) no(new Error(m.error.message));
  else ok(m.result);
});
const send = (method, params = {}) =>
  new Promise((ok, no) => {
    seq += 1;
    wait.set(seq, { ok, no });
    ws.send(JSON.stringify({ id: seq, method, params }));
  });
const run = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? expression);
  return r.result.value;
};

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1.5, mobile: false });

/* 화면 안에서 쓰는 손 — 글자로 단추를 찾고, 입력 칸에는 사람이 친 것처럼 값을 넣는다 */
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    window.__find = (q) => {
      if (q.startsWith('css:')) return document.querySelector(q.slice(4));
      const list = [...document.querySelectorAll('a,button,label,h1,h2,p,li,section,dl')]
        .filter((e) => e.getClientRects().length && e.textContent.trim().includes(q));
      return list.sort((a, b) => a.textContent.length - b.textContent.length)[0] ?? null;
    };
    window.__fill = (sel, v) => {
      const el = document.querySelector(sel);
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v);
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    };`,
});

const js = JSON.stringify;
async function until(q) {
  for (let i = 0; i < 160; i += 1) {
    if (await run(`!!window.__find?.(${js(q)})`).catch(() => false)) return;
    await sleep(250);
  }
  throw new Error(`화면에 「${q}」이(가) 없습니다 — ${await run("location.pathname")}`);
}
async function path(p) {
  for (let i = 0; i < 160; i += 1) {
    if ((await run("location.pathname").catch(() => "")) === p) return;
    await sleep(250);
  }
  throw new Error(`${p}(으)로 가지 않았습니다 — ${await run("location.pathname")}`);
}
async function click(q) {
  await until(q);
  await sleep(400);
  await run(`window.__find(${js(q)}).click()`);
  await sleep(500);
}
const fill = (sel, v) => run(`window.__fill(${js(sel)}, ${js(v)})`);

const marks = {};
/** 캡처 한 장 — targets 순서가 번호가 된다(「A||B」는 둘을 감싼 자리). at은 화면 맨 위로 올 자리, clip은 [x, y, 폭, 높이] */
async function shot(name, targets, at, [cx, cy, cw, ch]) {
  await run(`(() => { const s = document.createElement('style');
    s.textContent = 'nextjs-portal{display:none!important} *{caret-color:transparent!important;scroll-behavior:auto!important}';
    document.head.append(s); document.activeElement?.blur?.(); })()`);
  for (const q of targets.flatMap((t) => t.split("||"))) await until(q);
  if (at === "top") await run("scrollTo(0, 0)");
  else if (at === "bottom") await run("scrollTo(0, document.documentElement.scrollHeight)");
  else if (at) await run(`scrollTo(0, window.__find(${js(at)}).getBoundingClientRect().top + scrollY - 90)`);
  await run("document.fonts.ready.then(() => true)");
  await sleep(900);
  const spots = await run(`${js(targets)}.map((q) => {
    const rs = q.split("||").map((t) => window.__find(t).getBoundingClientRect());
    const left = Math.min(...rs.map((r) => r.left)), top = Math.min(...rs.map((r) => r.top));
    const right = Math.max(...rs.map((r) => r.right)), bottom = Math.max(...rs.map((r) => r.bottom));
    const p = (n, of) => Math.round((n / of) * 1000) / 10;
    return { x: p(left - ${cx}, ${cw}), y: p(top - ${cy}, ${ch}), w: p(right - left, ${cw}), h: p(bottom - top, ${ch}) };
  })`);
  marks[name] = { width: cw, height: ch, spots };
  spots.forEach((m, i) => {
    if (m.x < 0 || m.y < 0 || m.x + m.w > 100.5 || m.y + m.h > 100.5) console.warn(`! ${name}: 「${targets[i]}」이(가) 캡처 밖`, m);
  });
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  const cut = await sharp(Buffer.from(data, "base64"))
    .extract({ left: cx * 1.5, top: cy * 1.5, width: cw * 1.5, height: ch * 1.5 })
    .png()
    .toBuffer();
  await sharp(cut).webp({ quality: 84 }).toFile(`${OUT}/${name}.webp`);
  const boxes = spots.map((m, i) => {
    const x = (m.x / 100) * cw - 4, y = (m.y / 100) * ch - 4, w = (m.w / 100) * cw + 8, h = (m.h / 100) * ch + 8;
    const bx = x - 8, by = y + h / 2;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="#e5352b" stroke-width="2"/>
      <circle cx="${bx}" cy="${by}" r="12" fill="#e5352b"/>
      <text x="${bx}" y="${by + 4.5}" text-anchor="middle" font-family="Arial" font-size="13" font-weight="700" fill="#fff">${i + 1}</text>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw * 1.5}" height="${ch * 1.5}" viewBox="0 0 ${cw} ${ch}">${boxes.join("")}</svg>`;
  await sharp(cut).composite([{ input: Buffer.from(svg) }]).webp({ quality: 84 }).toFile(`${NOTICE}/${name}.webp`);
  console.log(name, await run("location.pathname"), await run("scrollY + ' / ' + document.documentElement.scrollHeight"));
}

try {
  await send("Page.navigate", { url: `${BASE}/design4/home` });
  await until("css:[role=dialog] a[href='/design7/community/notice/NT-parent-guide']");
  await sleep(3000);
  await shot("01-notice", ["css:[role=dialog] a[href='/design7/community/notice/NT-parent-guide']"], "top", [360, 190, 560, 530]);
  /* 공지를 누르면 안내 글로 가는지 본 뒤, 홈으로 돌아와 공지를 닫고 이어 간다 */
  await click("css:[role=dialog] a[href='/design7/community/notice/NT-parent-guide']");
  await path("/design7/community/notice/NT-parent-guide");
  await send("Page.navigate", { url: `${BASE}/design4/home` });
  await click("css:[role=dialog] button[aria-label='공지 닫기']");
  await until("css:header a[aria-label=회원가입]");
  await sleep(2000);
  await shot("02-home", ["css:aside a[href='/design4/signup/type']", "css:header a[aria-label=회원가입]"], "top", [0, 0, 1280, 700]);

  await click("css:aside a[href='/design4/signup/type']");
  await path("/design4/signup/type");
  await shot("03-type", ["css:main .grid > button:nth-child(1)"], "top", [220, 130, 840, 580]);

  await click("개인 회원으로 가입");
  await until("누가 가입하시나요?");
  await shot("04-role", ["css:main .grid > button:nth-child(2)"], "top", [220, 130, 840, 580]);

  await click("css:main .grid > button:nth-child(2)");
  await until("아이디로 회원가입");
  await shot("05-method", ["카카오 로그인||Google 계정으로 가입", "아이디로 회원가입"], "top", [300, 130, 680, 640]);

  await click("아이디로 회원가입");
  await path("/design4/signup/join");
  await until("css:#loginId");
  await fill("#loginId", "sky_parent");
  await click("중복 확인");
  await fill("#pw", "Sample-1234");
  await fill("#pw2", "Sample-1234");
  await fill("#name", "김보호");
  await shot("06-account", ["css:#loginId", "css:#pw", "css:#name"], "css:label[for=loginId]", [370, 30, 540, 600]);

  /* 공지 글에 쓰는 한 장 — 시연용 단추가 보이는 다음 화면 대신 누를 단추만 보인다 */
  await shot("99-verify-button", ["휴대폰 인증하기"], "css:label[for=name]", [370, 70, 540, 220]);
  await click("휴대폰 인증하기");
  await until("본인확인 창에서 인증을 진행해 주세요");
  await shot("07-verify", ["css:main [class*='14px'].p-5"], "css:label[for=name]", [370, 70, 540, 400]);

  await click("성인");
  await until("휴대폰 본인인증이 완료되었습니다");
  await click("모두 확인, 동의합니다.");
  await shot("08-terms", ["휴대폰 본인인증이 완료되었습니다", "css:main div:has(> ul.border-t)", "css:main button.w-full:last-of-type"], "css:label[for=name]", [370, 190, 540, 490]);

  await click("css:main button.w-full:last-of-type");
  /* 시안의 「가입하기」는 실제 주소(/signup/done · lib/account.ts의 next)로 빠진다. 적어 둔 값은 같은
     브라우저에 남으므로 시안의 같은 화면으로 이어 간다 */
  await path("/signup/done");
  await send("Page.navigate", { url: `${BASE}/design4/signup/done` });
  await path("/design4/signup/done");
  await until("가입이 완료되었습니다");
  await shot("09-done", ["css:main dl", "로그인하기"], "top", [370, 130, 540, 740]);

  await click("로그인하기");
  await path("/design4/login");
  await until("css:#login-id");
  await fill("#login-id", "sky_parent");
  await fill("#login-password", "Sample-1234");
  await shot("10-login", ["css:#login-id", "css:form button[type=submit]"], "top", [370, 90, 540, 650]);

  await click("css:form button[type=submit]");
  await path("/my/children/new");
  await until("css:#c-name");
  await fill("#c-name", "김하늘");
  await fill("#c-birth", "20170312");
  await click("css:[aria-labelledby=c-level] button:nth-child(1)");
  await fill("#c-grade", "3");
  await click("css:[aria-labelledby=c-has-phone] button:nth-child(2)");
  await shot("11-child", ["css:#c-name", "css:#c-birth", "css:[aria-labelledby=c-level]", "css:#c-grade", "css:[aria-labelledby=c-has-phone]"], "top", [160, 80, 1080, 590]);

  await shot("12-child-more", ["등록하고 접속코드 받기", "나중에 하기"], "bottom", [160, 440, 1080, 460]);

  await click("등록하고 접속코드 받기");
  await until("코드 복사");
  /* 접속코드는 부를 때마다 새로 나온다 — 캡처에는 예시 코드로 적는다 */
  await run(`(() => { const e = [...document.querySelectorAll('span')].find((s) => /^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(s.textContent.trim())); e.textContent = 'K7MQ-4XRT'; })()`);
  await shot("13-code", ["접속코드", "코드 복사", "학생 목록으로"], "top", [160, 70, 1080, 550]);

  writeFileSync("components/design7/marks.json", `${JSON.stringify(marks, null, 1)}\n`);
} finally {
  ws.close();
  chrome.kill();
  await sleep(800);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
