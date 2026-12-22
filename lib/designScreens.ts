/**
 * 디자인 보기 (/design/…) — 화면 한 장, 상태 하나마다 주소를 따로 둔다.
 *
 * 여기 모은 것은 WBS에는 있는데 화면이 없던 것들이다. 실제 화면과 달리 **저장소를 읽지 않는다.**
 * 로그인했는지, 무엇을 눌렀는지에 따라 모양이 바뀌면 같은 주소가 사람마다 다른 화면이 되어
 * 디자인을 주소로 넘길 수 없다. 그래서 로그인 전 · 로그인 후, 팝업이 열린 화면 · 닫힌 화면을
 * 주소로 가르고, 화면에 보이는 값은 전부 그 화면 파일에 적어 둔다.
 *
 * 단추는 대부분 눌러도 아무 일도 일어나지 않는다. 팝업을 여닫는 단추와 다음 상태로 가는
 * 단추만 그 상태의 주소로 이어 두었다.
 *
 * 주소는 `/design` + 실제 서비스 주소 + 상태다. 번호가 들어가는 주소는 예시 한 건으로 굳혔다.
 *
 * 둘째 묶음은 **화면은 있는데 WBS의 항목이 빠져 있던 것**이다(면담 배정 · 휴무일 · 면담 설정 ·
 * 마이크 점검 …). 지금 화면을 값만 적어 넣은 사본으로 세우고 빠진 항목을 얹었다. 같은 실제
 * 주소에 디자인이 둘이면(/my의 알림 종과 면담 상태) 상태 꼬리로 가른다.
 *
 * 셋째 묶음은 **접수 · 응시 · 정답과 해설 · 결과를 학생 대시보드 한 곳으로 모은 것**이다
 * (2026-10-12). 응시 존 헤더의 네 탭이 없어지고 그 화면들이 /student 아래로 옮겨 갔다 —
 * 진단 접수 · 내 진단 · 정답과 해설 · 진단 결과. 응시 존에 남은 첫 화면(진단 둘러보기)도 함께 둔다.
 * 네 화면은 같은 학생의 같은 진단을 말한다(components/design/screens/studentFlow.ts).
 *
 * 넷째 묶음은 **알아볼 수 없는 사진 답안을 다시 받는 길**이다(2026-10-21). 채점자가 「알아볼 수
 * 없음」을 고른 뒤의 운영자 확인 목록 · 요청 단추 · 최종 제출 뒤 보호자와 학생이 사진을 다시 올리는
 * 화면 · 메일 · 알림톡 · 알림 종. 모두 같은 학생의 같은 답을 말한다(components/design/screens/photoFlow.ts).
 */

import { siteMenu } from "@/lib/nav";
import { d4LegalGroup } from "@/lib/design4Legal";

export type DesignZone =
  | "account"
  | "exam"
  | "admin2"
  | "my"
  | "student"
  | "report"
  | "site"
  | "mail"
  | "message";

export const zoneLabel: Record<DesignZone, string> = {
  account: "가입 · 로그인",
  exam: "진단 응시",
  admin2: "운영 콘솔",
  my: "보호자",
  student: "학생",
  report: "진단 보고서",
  site: "공개 사이트",
  mail: "이메일",
  message: "알림톡 · 문자",
};

export type DesignState = {
  /** 화면 주소 뒤에 붙는 꼬리. 빈 값이면 화면 주소 그대로다 */
  slug: string;
  name: string;
  /**
   * 누구의 화면인가 — 목록의 「구분」 칸에 적힌다. 사람에 따라 갈리는 화면에만 적는다.
   *
   * **사람의 종류로 적는다** — 사용자 · 학생 · 보호자 · 전문가 · 최상위 관리자. 「비회원」이라고는
   * 적지 않는다(2026-10-12 요청). 같은 화면이 로그인 전과 후에 다르면 「사용자 · 로그인 전」처럼
   * 종류 뒤에 덧붙이고, 전문가로 가입하는 화면은 「전문가」다.
   */
  who?: string;
  /** 팝업이 열린 상태 */
  popup?: boolean;
  note?: string;
};

/**
 * 디자인을 모아 두는 구역 — 주소 맨 앞이 된다.
 *
 *   design   지금까지의 디자인 전부
 *   design2  2026-10-28 원안지 양식(10.22) 수정분만 따로(사용자 요청). 이번에 고친 화면을 그 전 디자인과
 *            섞지 않고 한 곳에서 넘기려는 것이다
 *   design3  2026-11-09 학생 홈(/student)을 대시보드로 다시 짠 시안(사용자 요청)
 *   design4  2026-11-12 공개 사이트(홈 · 하위 화면 전부)를 공공 교육 포털 모양으로 다시 짠 시안(사용자 요청).
 *            화면은 app/(design)/design4/(site)/ 아래 실제 주소와 같은 자리에 있다(design4Screens)
 *   design5  2026-11-26 문항 출제의 「파일 업로드」 · 「지식 베이스」 수정분만 따로(사용자 요청)
 *   design8  2026-12-01 진단 회차의 선택 삭제 · 상세 삭제와 문항 검수의 체크, 문항 목록 셋의 구성 · 일시 · 수정일시, 문항 상세의 성취기준 코드 여러 개, 12-02 보호자의 학생 상세 수정 · 삭제 · 홈에서 학생으로 바로 진단하기, 진단 접수의 맛보기 · 학교급 → 학년 칩(사용자 요청). design6 · design7은 이 목록을 쓰지 않는다
 *   design9  2026-12-03 회원 채점 다듬기 — 채점은 선택, 확신도 0.75 미만 문항이 있는 답안지 · 그 문항만 점수 입력,
 *            「진단 채점」 화면을 없애고 채점 창의 「근거 보기」 창으로, 리포트 승인에서 요약본 · 정밀본을 따로 발행(사용자 요청)
 *   design10 2026-12-04 문항 출제에서 문항마다 「음성 입력」 체크와 CBT의 음성 입력 단추(사용자 요청)
 *   design15 2026-12-09 보호자 홈 「학생으로 진단할까요?」 창 다듬기 — 지킬 것을 왼쪽 정렬 상자로 · 짧은 말 · 같은 너비 단추, 최종 제출 뒤 결과는 언제 · 어디서 보나 · 지금 할 일 안내, 보호자 결과 리포트 「전문가 확인 중」에 나오는 날 · 보는 법, 홈 · 학생 탭 학생 목록 칸 맞추기, 풀던 과목이 있으면 「진단 시작」 대신 「이어서 풀기」부터 하라는 창(사용자 요청)
 *   design16 2026-12-12 리포트를 섹션으로 나누어 만들기 — 해석 템플릿 = 섹션 하나(글 · 가로/세로 막대 · 육각형 · 표 · 이미지 …, 항목 · 글꼴 · 제목/본문 크기 · 제목 표시), 조립 규칙 = 오른쪽 템플릿을 A4 쪽에 끌어다 놓고 크기를 바꾸는 편집 화면, 정밀본 17쪽 · 요약본 3쪽 · 시스템 설정 알림(사용자 요청)
 *   design20 2026-12-22 결제와 상품 관리를 새 상품 구성에 맞추기 — 응시권 1 · 4회 · 패키지 다섯 · 맞춤학습 · 상담 · 캠프(따로 또는 더해서), 결제하면 이용권이 생기고 접수할 때 쓴다(사용자 요청)
 *   design11 2026-12-07 새 공지 폼의 썸네일 칸과 링크 열기 방식(새 탭 / 현재 탭), 1:1 문의의 카카오톡 채널, CBT 수학 기호 판, 최종 제출 학부모 설문 이메일, 정답과 해설의 리포트 단추, 리포트 승인의 「정밀본 보기」 이동 링크(사용자 요청)
 */
export type DesignArea = "design" | "design2" | "design3" | "design4" | "design5" | "design8" | "design9" | "design10" | "design11" | "design15" | "design16" | "design20";

export type DesignScreen = {
  /** 화면 컴포넌트를 찾는 열쇠 (app/(design)/design/[...path]/page.tsx · design2/[...path]/page.tsx) */
  id: string;
  /** 어느 구역의 디자인인가 — 적지 않으면 /design */
  area?: DesignArea;
  zone: DesignZone;
  name: string;
  /** WBS v4.3 번호 */
  wbs: string;
  /** 실제 서비스에서 이 화면이 놓일 주소 */
  real: string;
  /** 디자인 주소 — 앞에 /design(또는 area)이 붙는다 */
  base: string;
  states: DesignState[];
};

export const designScreens: DesignScreen[] = [
  {
    id: "expert-signup",
    zone: "account",
    name: "전문가 회원가입",
    wbs: "R.1.1",
    real: "/signup/type → /signup/join",
    base: "/signup/expert",
    states: [
      { slug: "", name: "회원 유형 선택", who: "전문가", note: "개인 / 전문가" },
      { slug: "method", name: "가입 수단 선택", who: "전문가" },
      { slug: "join", name: "정보 입력 · 빈 양식", who: "전문가", note: "아이디 가입" },
      { slug: "join/pass", name: "정보 입력 · 휴대폰 본인인증 진행 중", who: "전문가" },
      { slug: "join/terms", name: "정보 입력 · 약관 전문 펼침", who: "전문가" },
      { slug: "join/filled", name: "정보 입력 · 입력 완료", who: "전문가" },
      { slug: "join/error", name: "정보 입력 · 입력 오류", who: "전문가" },
      { slug: "join/minor", name: "정보 입력 · 성년이 아님", who: "전문가", note: "본인인증 결과 미성년" },
      { slug: "join/social", name: "정보 입력 · 간편 가입", who: "전문가", note: "카카오 · 네이버 · 구글" },
    ],
  },
  {
    id: "expert-waiting",
    zone: "admin2",
    name: "가입 승인 대기",
    wbs: "R.1.1 · R.1.2",
    real: "/admin2 (승인 전 전문가)",
    base: "/admin2/waiting",
    states: [
      { slug: "", name: "승인을 기다리는 중", who: "전문가", note: "가입 직후 도착하는 화면" },
      { slug: "rejected", name: "가입 신청 반려", who: "전문가" },
      { slug: "no-duty", name: "받은 권한 없음", who: "전문가", note: "승인 뒤 권한을 모두 거둔 계정" },
    ],
  },
  {
    id: "approvals",
    zone: "admin2",
    name: "가입 승인 · 권한 부여",
    wbs: "R.1.2 · R.1.3",
    real: "/admin2/approvals · /admin2/approvals/[id]",
    base: "/admin2/approvals",
    states: [
      { slug: "", name: "목록 · 대기", who: "최상위 관리자" },
      { slug: "empty", name: "목록 · 대기 중인 신청 없음", who: "최상위 관리자" },
      { slug: "approved", name: "목록 · 승인됨", who: "최상위 관리자", note: "준 권한이 함께 보인다" },
      { slug: "EX-2610-004", name: "상세 · 권한을 고르기 전", who: "최상위 관리자", note: "승인 단추가 눌리지 않는다" },
      { slug: "EX-2610-004/picked", name: "상세 · 권한을 고름", who: "최상위 관리자" },
      { slug: "EX-2610-004/conflict", name: "상세 · 출제자와 검토자를 함께 고름", who: "최상위 관리자", note: "경고" },
      { slug: "EX-2610-004/approve", name: "승인 확인 창", who: "최상위 관리자", popup: true },
      { slug: "EX-2610-004/approved", name: "상세 · 승인됨", who: "최상위 관리자" },
      { slug: "EX-2610-004/edit", name: "상세 · 승인 뒤 권한 수정", who: "최상위 관리자" },
      { slug: "EX-2610-004/reject", name: "반려 확인 창", who: "최상위 관리자", popup: true },
      { slug: "EX-2610-004/rejected", name: "상세 · 반려됨", who: "최상위 관리자" },
    ],
  },
  {
    id: "console-login",
    zone: "admin2",
    name: "관리자 로그인",
    wbs: "v4/ch/6.2.1 · Q3 6.2.3",
    real: "/admin2 (로그인 전)",
    base: "/admin2/login",
    states: [
      { slug: "", name: "로그인", who: "최상위 관리자" },
      { slug: "error", name: "아이디 · 비밀번호 틀림", who: "최상위 관리자" },
      { slug: "locked", name: "로그인 잠김", who: "최상위 관리자", note: "5번 틀린 뒤" },
      { slug: "mfa", name: "2단계 인증", who: "최상위 관리자" },
    ],
  },
  {
    id: "console-me",
    zone: "admin2",
    name: "내 정보",
    wbs: "Q3 6.4.2 · Q3 3.3.3",
    real: "/admin2/me",
    base: "/admin2/me",
    states: [
      { slug: "", name: "최상위 관리자로 로그인", who: "최상위 관리자", note: "왼쪽 메뉴 맨 아래 「내 정보」 — 어느 권한으로 들어와도 같은 자리" },
      { slug: "first", name: "처음 받은 비밀번호 사용 중", who: "최상위 관리자", note: "비밀번호를 바꾸라는 안내" },
      { slug: "edit", name: "연락처 수정 중", who: "최상위 관리자" },
      { slug: "password", name: "비밀번호 변경 창", who: "최상위 관리자", popup: true },
      { slug: "password/error", name: "비밀번호 변경 창 · 입력 오류", who: "최상위 관리자", popup: true },
      { slug: "password/done", name: "비밀번호 변경 완료", who: "최상위 관리자" },
      { slug: "mfa", name: "2단계 인증 다시 설정 창", who: "최상위 관리자", popup: true },
      { slug: "find", name: "화면 찾기 창 · 「내 정보」를 찾은 모습", who: "최상위 관리자", popup: true, note: "메뉴 그룹 밖에 있는 「내 정보」도 화면 찾기에 나온다" },
      { slug: "author", name: "출제자로 로그인", who: "전문가", note: "왼쪽 메뉴에 문항 출제 · 문항 은행 · 내 정보" },
      { slug: "reviewer", name: "검토자로 로그인", who: "전문가", note: "왼쪽 메뉴에 문항 검수 · 문항 은행 · 내 정보" },
      { slug: "grader", name: "진단 위원으로 로그인", who: "전문가", note: "왼쪽 메뉴에 진단 채점 · 회원 채점 · 내 정보" },
      { slug: "counselor", name: "상담사로 로그인", who: "전문가", note: "왼쪽 메뉴에 내 상담 · 내 상담 일정 · 내 정보 · 프로필이 상담사 카드에 표시된다" },
      { slug: "expert", name: "권한을 둘 받은 계정으로 로그인", who: "전문가", note: "출제자 · 상담사 권한을 함께 받은 계정" },
    ],
  },
  {
    id: "student-new",
    zone: "admin2",
    name: "학생 등록",
    wbs: "v4/new/students-new",
    real: "/admin2/students/new",
    base: "/admin2/students/new",
    states: [
      { slug: "", name: "빈 양식" },
      { slug: "filled", name: "입력 완료" },
      { slug: "error", name: "입력 오류", note: "이미 등록된 학생 · 필수 항목 누락" },
      { slug: "guardian", name: "보호자 찾기 창", popup: true },
      { slug: "confirm", name: "등록 확인 창", popup: true },
      { slug: "done", name: "등록 완료 · 접속코드 창", popup: true },
    ],
  },
  {
    id: "consult-products",
    zone: "admin2",
    name: "면담 상품",
    wbs: "L.2.11",
    real: "/admin2/consult-products",
    base: "/admin2/consult-products",
    states: [
      { slug: "", name: "목록" },
      { slug: "empty", name: "목록 · 등록된 상품 없음" },
      { slug: "new", name: "상품 등록 · 빈 양식" },
      { slug: "CP-02", name: "상품 수정" },
      { slug: "CP-02/error", name: "상품 수정 · 입력 오류" },
      { slug: "CP-02/delete", name: "삭제 확인 창", popup: true },
    ],
  },
  {
    id: "metrics",
    zone: "admin2",
    name: "운영 지표",
    wbs: "L.2.13 · Q3 6.2.4",
    real: "/admin2/metrics",
    base: "/admin2/metrics",
    states: [
      { slug: "", name: "이번 달" },
      { slug: "empty", name: "집계된 값 없음" },
      { slug: "formula", name: "면담 신청률 계산 방식 창", popup: true },
    ],
  },
  {
    id: "interview-record",
    zone: "admin2",
    name: "면담 결과 기록 · 종료 승인",
    wbs: "L.2.12",
    real: "/admin2/interviews/[id]/record",
    base: "/admin2/interviews/record",
    states: [
      { slug: "", name: "승인 대기", note: "상담사가 기록을 제출한 상태" },
      { slug: "waiting", name: "기록 대기", note: "면담은 끝났고 기록 기한 안" },
      { slug: "overdue", name: "기록 기한 초과" },
      { slug: "write", name: "운영자가 대신 기록" },
      { slug: "return", name: "보완 요청 창", popup: true },
      { slug: "returned", name: "보완 요청 후", note: "상담사가 다시 제출하기를 기다리는 상태" },
      { slug: "approve", name: "승인 · 종료 확인 창", popup: true },
      { slug: "closed", name: "종료됨" },
    ],
  },
  {
    id: "my-interview",
    zone: "my",
    name: "면담 일정 상세",
    wbs: "M.2.9",
    real: "/my/interviews/[code]",
    base: "/my/interviews/detail",
    states: [
      { slug: "", name: "예약 확정 · 화상", who: "보호자", note: "아직 입장할 수 없는 때" },
      { slug: "video-open", name: "예약 확정 · 화상 · 입장 가능", who: "보호자" },
      { slug: "onsite", name: "예약 확정 · 대면", who: "보호자", note: "장소 안내" },
      { slug: "phone", name: "예약 확정 · 전화", who: "보호자" },
      { slug: "pay-wait", name: "결제 대기", who: "보호자" },
      { slug: "assigning", name: "전문가 배정 중", who: "보호자" },
      { slug: "done", name: "면담 완료", who: "보호자" },
      { slug: "canceled", name: "취소됨", who: "보호자" },
      { slug: "cancel", name: "예약 취소 확인 창", who: "보호자", popup: true },
      { slug: "receipt", name: "영수증 창", who: "보호자", popup: true },
    ],
  },
  {
    id: "student-interview",
    zone: "student",
    name: "면담 일정 상세",
    wbs: "M.2.9 · M.2.7",
    real: "/student/interviews/[code]",
    base: "/student/interviews/detail",
    states: [
      { slug: "", name: "예약 확정 · 화상", who: "학생 (만 14세 이상)" },
      { slug: "cancel", name: "예약 취소 확인 창", who: "학생 (만 14세 이상)", popup: true },
    ],
  },
  {
    id: "my-bell",
    zone: "my",
    name: "알림 (머리글의 종)",
    wbs: "v4/ns/7.1.1",
    real: "/my",
    base: "/my",
    states: [
      { slug: "", name: "새 알림 있음", who: "보호자" },
      { slug: "alerts", name: "알림 목록 열림", who: "보호자", popup: true },
      { slug: "alerts-empty", name: "알림 목록 열림 · 알림 없음", who: "보호자", popup: true },
      { slug: "read", name: "새 알림 없음", who: "보호자" },
      { slug: "photo", name: "새 알림 있음 · 답 사진을 다시 올려 달라는 요청", who: "보호자", note: "이서준의 보호자 이정민 · 홈 맨 위에 할 일과 「사진 다시 올리기」" },
      { slug: "photo/alerts", name: "알림 목록 열림 · 답 사진을 다시 올려 달라는 요청", who: "보호자", popup: true },
    ],
  },
  {
    id: "my-notifications",
    zone: "my",
    name: "알림 전체 보기",
    wbs: "v4/ns/7.1.1",
    real: "/my/notifications",
    base: "/my/notifications",
    states: [
      { slug: "", name: "목록", who: "보호자" },
      { slug: "empty", name: "알림 없음", who: "보호자" },
    ],
  },
  {
    id: "student-bell",
    zone: "student",
    name: "알림 (머리글의 종)",
    wbs: "M.2.14",
    real: "/student",
    base: "/student",
    states: [
      { slug: "", name: "새 알림 있음", who: "학생 (만 14세 미만)" },
      { slug: "alerts", name: "알림 목록 열림", who: "학생 (만 14세 미만)", popup: true },
      { slug: "alerts-empty", name: "알림 목록 열림 · 알림 없음", who: "학생 (만 14세 미만)", popup: true },
      { slug: "teen", name: "새 알림 있음", who: "학생 (만 14세 이상)" },
      { slug: "teen/alerts", name: "알림 목록 열림", who: "학생 (만 14세 이상)", popup: true },
      { slug: "photo", name: "새 알림 있음 · 답 사진을 다시 올려 달라는 요청", who: "학생 (만 14세 미만)", note: "홈의 「지금 할 일」에 요청 · 「사진 다시 올리기」" },
      { slug: "photo/alerts", name: "알림 목록 열림 · 답 사진을 다시 올려 달라는 요청", who: "학생 (만 14세 미만)", popup: true },
    ],
  },
  {
    id: "answer-photo",
    zone: "my",
    name: "사진 다시 올리기 · 알림톡 · 메일로 받은 링크",
    wbs: "Q.1.6",
    real: "/answer/photo?req=[링크]",
    base: "/answer/photo",
    states: [
      { slug: "", name: "올리기 전", who: "보호자", note: "로그인 없이 링크로 엶 · 다시 찍을 문항과 처음 사진 · 처음에 쓴 종이를 그대로 · 다시 찍는 법" },
      { slug: "picked", name: "사진을 고른 뒤", who: "보호자", note: "보내기 전에 크게 보고 확인 · 돌리기 · 다른 사진으로 바꾸기" },
      { slug: "error", name: "사진이 아닌 파일을 고름", who: "보호자" },
      { slug: "sent", name: "보낸 뒤", who: "보호자", note: "채점을 이어서 하고 결과가 발행되면 알린다는 안내" },
      { slug: "done", name: "이미 보낸 링크를 다시 엶", who: "보호자" },
      { slug: "expired", name: "기한이 지난 링크", who: "보호자", note: "지금 올라와 있는 사진으로 채점한다는 안내" },
    ],
  },
  {
    id: "experts",
    zone: "site",
    name: "상담 전문가 소개",
    wbs: "R.1.8",
    real: "/experts · /experts/[id]",
    base: "/experts",
    states: [
      { slug: "", name: "목록", who: "사용자 · 로그인 전" },
      { slug: "member", name: "목록", who: "사용자 · 로그인 후" },
      { slug: "empty", name: "목록 · 소개할 전문가 없음", who: "사용자 · 로그인 전" },
      { slug: "kim-jiwon", name: "상세", who: "사용자 · 로그인 전" },
      { slug: "member/kim-jiwon", name: "상세", who: "사용자 · 로그인 후" },
      { slug: "kim-jiwon/login", name: "로그인 안내 창", who: "사용자 · 로그인 전", popup: true },
      { slug: "member/kim-jiwon/no-report", name: "진단 결과 필요 안내 창", who: "사용자 · 로그인 후", popup: true },
    ],
  },
  /* ── 진단 응시 — 응시 존의 첫 화면. 머리의 네 탭이 없어진 뒤의 모습이다 ── */
  {
    id: "exam-browse",
    zone: "exam",
    name: "진단 둘러보기 (응시 존의 첫 화면)",
    wbs: "v4/ns/5.1.2",
    real: "/exam",
    base: "/exam",
    states: [
      { slug: "", name: "진단 목록", who: "사용자 · 로그인 전", note: "줄마다 「무료로 풀어보기」 · 머리가 한 줄이다" },
      { slug: "card", name: "진단 목록 · 카드로 보기", who: "사용자 · 로그인 전" },
      { slug: "empty", name: "진단 목록 · 찾는 진단 없음", who: "사용자 · 로그인 전" },
      { slug: "student", name: "내 진단으로 넘어가는 중", who: "학생", note: "학생은 자기 대시보드로 보낸다" },
      { slug: "parent", name: "응시는 학생 계정에서", who: "보호자" },
    ],
  },
  /* ── 진단 응시 — 머리의 「나가기」 (가입 전 셋트 · 무료 진단 · 유료 진단) ── */
  {
    id: "exam-trial",
    zone: "exam",
    name: "셋트 응시 · 나가기",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/trial/[회차]/[학년]",
    base: "/exam/session/trial",
    states: [
      { slug: "", name: "응시 중", who: "사용자 · 로그인 전", note: "머리 오른쪽 끝의 「나가기」" },
      { slug: "exit", name: "나가기 확인 창", who: "사용자 · 로그인 전", popup: true },
      { slug: "left", name: "나간 뒤 · 표지로 돌아옴", who: "사용자 · 로그인 전", note: "답은 창을 닫기 전까지 남는다" },
    ],
  },
  {
    id: "exam-free",
    zone: "exam",
    name: "무료 진단 응시 · 나가기",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/free",
    base: "/exam/session/free",
    states: [
      { slug: "", name: "응시 중", who: "학생 · 무료", note: "머리 오른쪽 끝의 「나가기」" },
      { slug: "exit", name: "나가기 확인 창", who: "학생 · 무료", popup: true },
      { slug: "left", name: "나간 뒤 · 남은 기회 있음", who: "학생 · 무료" },
      { slug: "left/none", name: "나간 뒤 · 남은 기회 없음", who: "학생 · 무료" },
    ],
  },
  {
    id: "exam-paid",
    zone: "exam",
    name: "유료 진단 응시 · 나가기",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/paid/[과목]",
    base: "/exam/session/paid",
    states: [
      { slug: "", name: "응시 중", who: "학생 · 유료", note: "머리 오른쪽 끝의 「나가기」" },
      { slug: "exit", name: "나가기 확인 창", who: "학생 · 유료", popup: true },
      { slug: "left", name: "나간 뒤 · 남은 기회 있음", who: "학생 · 유료" },
      { slug: "left/none", name: "나간 뒤 · 남은 기회 없음", who: "학생 · 유료" },
    ],
  },
  /* ── 진단 응시 — 함께 읽는 자료가 없는 독립 문항. 왼쪽 자료 칸 없이 문항만 가운데에 선다 ── */
  {
    id: "exam-match",
    zone: "exam",
    name: "독립 문항 · 선 잇기",
    wbs: "없음",
    real: "/exam/session/paid/[과목]",
    base: "/exam/session/match",
    states: [
      { slug: "", name: "잇기 전", who: "학생 · 유료", note: "왼쪽 자료 칸이 없다 · 왼쪽 2개와 오른쪽 5개 · 직접 이어 보는 화면은 /exam/session/design/match" },
      { slug: "picked", name: "왼쪽 항목을 고른 뒤", who: "학생 · 유료", note: "이을 오른쪽 항목을 누르면 선이 이어진다" },
      { slug: "doing", name: "잇는 중", who: "학생 · 유료", note: "선 3개 · 왼쪽 한 항목에 선 여럿" },
      { slug: "done", name: "모두 이은 뒤", who: "학생 · 유료", note: "문항 이동판과 「응답」 수에 답한 문항으로 표시된다" },
    ],
  },
  /* ── 진단 응시 — 출제할 때 답 칸 표시로 쓴 문항(2026-10-16). 칸이 문항 글의 그 자리에 선다 ── */
  {
    id: "exam-slots",
    zone: "exam",
    name: "답 칸 표시로 쓴 문항",
    wbs: "없음",
    real: "/exam/session/paid/[과목]",
    base: "/exam/session/slots",
    states: [
      { slug: "", name: "쓰기 전", who: "학생 · 유료", note: "괄호 자리에 짧은 칸 · 「이유를 쓰시오」 아래 쓰는 칸 · 직접 써 보는 화면은 /exam/session/design/slots" },
      { slug: "doing", name: "짧은 칸만 쓴 뒤", who: "학생 · 유료", note: "칸을 다 채우지 않아 아직 답한 문항으로 세지 않는다" },
      { slug: "done", name: "모두 쓴 뒤", who: "학생 · 유료", note: "문항 이동판과 「응답」 수에 답한 문항으로 표시된다" },
    ],
  },

  /* ── 접수 · 응시 · 정답과 해설 · 결과를 학생 대시보드로 모은 것 ── */
  {
    id: "student-apply",
    zone: "student",
    name: "진단 접수",
    wbs: "v4/new/22",
    real: "/student/apply",
    base: "/student/apply",
    states: [
      { slug: "", name: "진단 목록 · 접수 전", who: "학생", note: "예전 응시 존의 「접수하기」 탭" },
      { slug: "card", name: "진단 목록 · 카드로 보기", who: "학생" },
      { slug: "empty", name: "진단 목록 · 찾는 진단 없음", who: "학생" },
      { slug: "confirm", name: "접수 확인 창 · 유료 진단", who: "학생 · 응시권 있음", popup: true },
      { slug: "confirm/free", name: "접수 확인 창 · 무료 진단", who: "학생 · 응시권 없음", popup: true },
      { slug: "done", name: "접수 완료 창 · 유료 진단", who: "학생 · 응시권 있음", popup: true },
      { slug: "done/free", name: "접수 완료 창 · 무료 진단", who: "학생 · 응시권 없음", popup: true },
      { slug: "applied", name: "접수한 뒤 · 유료 진단", who: "학생 · 응시권 있음", note: "그 줄이 「내 진단에서 보기」로 바뀐다" },
      { slug: "applied/free", name: "접수한 뒤 · 무료 진단", who: "학생 · 응시권 없음" },
      { slug: "guardian", name: "보호자가 학생 접속코드로 들어옴", who: "보호자", note: "접수는 학생이 한다" },
    ],
  },
  {
    id: "student-exams",
    zone: "student",
    name: "내 진단 (응시)",
    wbs: "v4/new/32 · v4/new/20 · v4/ns/5.1.2",
    real: "/student/exams · /student/exams/[회차]/[학년] · …/[학년]/photo",
    base: "/student/exams",
    states: [
      { slug: "", name: "목록", who: "학생", note: "예전 응시 존의 「응시하기」 탭" },
      { slug: "empty", name: "목록 · 접수한 진단 없음", who: "학생" },
      { slug: "2026-4/e4", name: "진단 한 건 · 시작 전", who: "학생 · 유료" },
      { slug: "2026-4/e4/doing", name: "진단 한 건 · 한 과목 제출", who: "학생 · 유료" },
      { slug: "2026-4/e4/submitted", name: "진단 한 건 · 과목을 모두 제출", who: "학생 · 유료", note: "「제출 완료」가 눌린다" },
      { slug: "2026-4/e4/sms", name: "설문 링크 문자 보내기 창", who: "학생 · 유료", popup: true },
      { slug: "2026-4/e4/final", name: "최종 제출 확인 창", who: "학생 · 유료", popup: true },
      { slug: "2026-4/e4/final/missing", name: "최종 제출 확인 창 · 내지 않은 설문 있음", who: "학생 · 유료", popup: true },
      { slug: "2026-4/e4/reviewing", name: "진단 한 건 · 최종 제출 뒤", who: "학생 · 유료", note: "「정답과 해설 보기」" },
      { slug: "2026-4/e4/photo", name: "진단 한 건 · 답 사진을 다시 올려 달라는 요청", who: "학생 · 유료", note: "최종 제출 뒤 운영자가 요청 · 맨 위에 요청과 「사진 다시 올리기」" },
      { slug: "2026-4/e4/photo/upload", name: "사진 다시 올리기 · 올리기 전", who: "학생 · 유료", note: "다시 찍을 문항과 처음 사진 · 처음에 쓴 종이를 그대로 · 다시 찍는 법" },
      { slug: "2026-4/e4/photo/picked", name: "사진 다시 올리기 · 사진을 고른 뒤", who: "학생 · 유료", note: "보내기 전에 크게 보고 확인 · 보낸 뒤에는 바꿀 수 없다" },
      { slug: "2026-4/e4/photo/sent", name: "사진 다시 올리기 · 보낸 뒤", who: "학생 · 유료", note: "채점을 이어서 한다는 안내 · 「내 진단으로」" },
      { slug: "2026-4/e4/free", name: "진단 한 건 · 시작 전", who: "학생 · 무료", note: "20문항을 한 번에 응시" },
      { slug: "2026-4/e4/free/submitted", name: "진단 한 건 · 20문항 제출", who: "학생 · 무료" },
      { slug: "2026-4/e4/guardian", name: "진단 한 건 · 보호자가 학생 접속코드로 들어옴", who: "보호자", note: "학부모 설문만 한다" },
      { slug: "2026-3/e4", name: "진단 한 건 · 결과 발행", who: "학생 · 유료", note: "「정답과 해설」 「결과 보기」" },
      { slug: "2026-1/e4", name: "진단 한 건 · 기간 종료", who: "학생 · 무료", note: "최종 제출하지 못한 진단" },
    ],
  },
  {
    id: "student-answers",
    zone: "student",
    name: "정답과 해설",
    wbs: "없음",
    real: "/student/answers · /student/answers/[회차]/[학년]",
    base: "/student/answers",
    states: [
      { slug: "", name: "목록", who: "학생", note: "예전 응시 존의 「정답과 해설」 탭" },
      { slug: "empty", name: "목록 · 접수한 진단 없음", who: "학생" },
      { slug: "2026-3/e4", name: "진단 한 건 · 정오표 · 채점 중", who: "학생 · 유료", note: "내려받기 PDF · CSV · 인쇄" },
      { slug: "2026-3/e4/math", name: "정오표 · 사진 답안과 긴 글", who: "학생 · 유료", note: "수학 과목을 편 상태" },
      { slug: "2026-3/e4/review", name: "답안 풀이 보기 창 · 정답", who: "학생 · 유료", popup: true, note: "응시 화면과 같은 틀" },
      { slug: "2026-3/e4/review/wrong", name: "답안 풀이 보기 창 · 오답", who: "학생 · 유료", popup: true },
      { slug: "2026-3/e4/review/empty", name: "답안 풀이 보기 창 · 미응답", who: "학생 · 유료", popup: true },
      { slug: "2026-3/e4/review/essay", name: "답안 풀이 보기 창 · 논술형 채점 중", who: "학생 · 유료", popup: true, note: "긴 글" },
      { slug: "2026-3/e4/review/photo", name: "답안 풀이 보기 창 · 사진 답안 채점 중", who: "학생 · 유료", popup: true },
      { slug: "2026-3/e4/review/short", name: "답안 풀이 보기 창 · 단답형 오답", who: "학생 · 유료", popup: true, note: "묶인 두 문항" },
      { slug: "2026-3/e4/graded", name: "진단 한 건 · 정오표 · 채점이 끝난 뒤", who: "학생 · 유료", note: "부분 정답 △" },
      { slug: "2026-3/e4/graded/review", name: "답안 풀이 보기 창 · 부분 정답과 해설", who: "학생 · 유료", popup: true, note: "채점자가 적은 해설" },
      { slug: "2026-3/e4/coach", name: "맞춤 학습 창", who: "학생 · 유료", popup: true },
      { slug: "2026-3/e4/match", name: "정오표 · 선 잇기 문항이 든 과학", who: "학생 · 유료", note: "과학 5번이 선 잇기 독립 문항 · 정답과 내 답이 글로 적힌다" },
      { slug: "2026-3/e4/match/review", name: "답안 풀이 보기 창 · 선 잇기 오답", who: "학생 · 유료", popup: true, note: "바르게 이은 선 · 잘못 이은 선 · 잇지 않은 정답 · 왼쪽 자료 칸이 없다" },
      { slug: "2026-3/e4/slots", name: "정오표 · 답 칸 표시로 쓴 문항이 든 과학", who: "학생 · 유료", note: "과학 5번 · 서술 칸이 있어 「채점 중」" },
      { slug: "2026-3/e4/slots/review", name: "답안 풀이 보기 창 · 답 칸 표시로 쓴 문항", who: "학생 · 유료", popup: true, note: "괄호 자리 · 「이유를 쓰시오」 아래에 낸 답이 그 자리에 그대로" },
      { slug: "2026-2/e4", name: "진단 한 건 · 정오표", who: "학생 · 무료", note: "20문항" },
      { slug: "2026-4/e4", name: "진단 한 건 · 최종 제출 전", who: "학생", note: "정답이 아직 열리지 않았다" },
    ],
  },
  {
    id: "student-result-wait",
    zone: "student",
    name: "진단 결과 · 결과를 기다리는 화면과 발행된 결과지",
    wbs: "v4/new/student-results",
    real: "/student/results/[회차]/[학년]",
    base: "/student/results",
    states: [
      { slug: "2026-4/e4", name: "전문가 확인 중", who: "학생", note: "「정답과 해설 보기」" },
      { slug: "2026-3/e4", name: "결과지 · 스케줄러가 발행한 뒤", who: "학생", note: "채점 완료 7일 뒤 아침에 자동 발행 · 「전문가 진단」은 조립 규칙이 넣은 문단 그대로" },
    ],
  },

  /* ── 화면은 있는데 항목이 빠져 있던 것 ── */
  {
    id: "interview-detail",
    zone: "admin2",
    name: "면담 상세 · 상담사 배정과 알림 발송",
    wbs: "L.2.4 · L.2.5",
    real: "/admin2/interviews/[id]",
    base: "/admin2/interviews/CS-2610-0019",
    states: [
      { slug: "", name: "상담사 배정 대기 · 추천 목록", note: "신청자가 「관리자 배정 요청」을 고른 신청" },
      { slug: "assign", name: "배정 확인 창", popup: true },
      { slug: "assigned", name: "상담사 배정됨" },
      { slug: "auto", name: "자동 배정된 신청", note: "분야 일치 → 시간 가능 → 주간 배정이 가장 적은 사람" },
      { slug: "no-match", name: "추천할 상담사 없음", note: "그 시간에 가능한 상담사가 없을 때" },
      { slug: "notify", name: "알림 발송 창", popup: true },
      { slug: "notified", name: "알림 발송 뒤", note: "발송 내역에 한 줄이 늘어난다" },
    ],
  },
  {
    id: "counselor-detail",
    zone: "admin2",
    name: "상담사 상세 · 주간 배정 현황과 휴무일",
    wbs: "L.2.9 · L.2.10",
    real: "/admin2/counselors/[id]",
    base: "/admin2/counselors/kim-jiwon",
    states: [
      { slug: "", name: "주간 배정 현황 · 휴무일" },
      { slug: "week/next", name: "다음 주 · 배정 없음" },
      { slug: "dayoff", name: "휴무일 추가 창", popup: true },
      { slug: "dayoff/conflict", name: "휴무일 추가 창 · 그날 잡힌 면담 있음", popup: true },
      { slug: "dayoff/added", name: "휴무일 추가 뒤" },
      { slug: "dayoff/delete", name: "휴무일 삭제 확인 창", popup: true },
    ],
  },
  {
    id: "settings-interview",
    zone: "admin2",
    name: "시스템 설정 · 면담 설정",
    wbs: "L.2.14",
    real: "/admin2/settings",
    base: "/admin2/settings",
    states: [
      { slug: "interview", name: "면담 설정", note: "자동 배정 · 기록 기한 · 자동 종료 일수" },
      { slug: "interview/edit", name: "면담 설정 · 수정 중" },
      { slug: "interview/manual", name: "면담 설정 · 자동 배정 끔" },
      { slug: "interview/error", name: "면담 설정 · 입력 오류" },
      { slug: "interview/saved", name: "면담 설정 · 저장 완료" },
    ],
  },
  {
    id: "staff-counselor",
    zone: "admin2",
    name: "운영자 · 연결된 상담사 프로필",
    wbs: "L.2.16",
    real: "/admin2/staff · /admin2/staff/[id]",
    base: "/admin2/staff",
    states: [
      { slug: "", name: "목록 · 상담사 표시" },
      { slug: "EX-2609-001", name: "상세 · 상담사 프로필 연결됨" },
      { slug: "EX-2609-001/hidden", name: "상세 · 상담사 프로필 숨김", note: "소개 페이지와 면담 신청에 보이지 않는 상태" },
      { slug: "EX-2609-002", name: "상세 · 상담사 권한 없음" },
    ],
  },
  {
    id: "payments-counsel",
    zone: "admin2",
    name: "결제 내역 · 면담 구분",
    wbs: "K.2.3",
    real: "/admin2/payments",
    base: "/admin2/payments",
    states: [
      { slug: "", name: "전체 · 「구분」 열과 필터" },
      { slug: "counsel", name: "면담 결제만" },
      { slug: "exam", name: "진단 결제만" },
      { slug: "counsel/empty", name: "면담 결제만 · 그 기간에 결제 없음" },
    ],
  },
  {
    id: "audit-interview",
    zone: "admin2",
    name: "감사 로그 · 면담과 전문가 활동 기록",
    wbs: "K.1.6",
    real: "/admin2/audit",
    base: "/admin2/audit",
    states: [
      { slug: "", name: "전체 · 새 기록 포함" },
      { slug: "interview", name: "면담 기록만" },
      { slug: "expert", name: "전문가 활동만" },
      { slug: "rest", name: "그 외 기록만", note: "스케줄러 변경 · 조립 규칙 변경 · 리포트 자동 발행 · 사진 다시 올리기 요청 · 기한 늘림 · 채점으로 돌려보냄 기록이 여기에 표시된다" },
    ],
  },
  {
    id: "grading-answers",
    zone: "admin2",
    name: "채점 상세 · 음성 입력 답과 사진 답안",
    wbs: "Q.1.6",
    real: "/admin2/grading/[id]",
    base: "/admin2/grading/answers",
    states: [
      { slug: "voice", name: "음성으로 입력한 답", who: "채점자", note: "말한 것을 받아 적은 글을 채점한다" },
      { slug: "file", name: "사진 답안 · 확인 전", who: "채점자" },
      { slug: "file/zoom", name: "사진 크게 보기 창", who: "채점자", popup: true },
      { slug: "file/scored", name: "사진 답안 · 채점함", who: "채점자" },
      { slug: "file/unreadable", name: "사진 답안 · 알아볼 수 없음", who: "채점자", note: "저장하면 운영자 확인으로 넘어간다" },
      { slug: "file/waiting", name: "사진 답안 · 운영자 확인 중", who: "채점자", note: "보호자에게 다시 올려 달라고 요청한 동안 점수 칸이 잠긴다" },
      { slug: "file/reuploaded", name: "사진 답안 · 다시 올라온 사진", who: "채점자", note: "채점 대기로 돌아옴 · 처음 사진과 나란히 보고 같은 종이인지 확인" },
    ],
  },
  /* ── 채점자가 「알아볼 수 없음」으로 넘긴 사진 답안 — 운영자가 보호자에게 다시 올려 달라고 요청한다(2026-10-21) ── */
  {
    id: "grading-checks",
    zone: "admin2",
    name: "운영자 확인 · 알아볼 수 없는 사진 답안",
    wbs: "Q.1.6",
    real: "/admin2/grading/checks · /admin2/grading/checks/[응답]",
    base: "/admin2/grading/checks",
    states: [
      { slug: "", name: "목록 · 확인 대기", who: "최상위 관리자", note: "왼쪽 메뉴 채점 관리의 「운영자 확인」 · 채점자가 넘긴 이유와 넘긴 때" },
      { slug: "requested", name: "목록 · 다시 올리기 요청함", who: "최상위 관리자", note: "기한 · 보호자가 알림톡을 읽었는지" },
      { slug: "expired", name: "목록 · 기한 지남", who: "최상위 관리자" },
      { slug: "done", name: "목록 · 처리 완료", who: "최상위 관리자", note: "다시 올라와 채점 대기로 돌아간 것 · 다시 받지 않고 채점으로 돌려보낸 것" },
      { slug: "empty", name: "목록 · 확인할 응답 없음", who: "최상위 관리자" },
      { slug: "SC-2610-0164", name: "상세 · 확인 대기 · 흐린 사진", who: "최상위 관리자", note: "채점자가 넘긴 이유와 메모 · 사진 · 학생과 보호자 · 「다시 올려 달라고 요청」" },
      { slug: "SC-2610-0164/request", name: "다시 올려 달라고 요청하는 창", who: "최상위 관리자", popup: true, note: "이유 · 보호자에게 보낼 말 · 올릴 기한 3일 · 보낼 곳(알림톡 · 이메일 · 앱 알림)" },
      { slug: "SC-2610-0164/requested", name: "상세 · 요청한 뒤 · 다시 올라오기를 기다림", who: "최상위 관리자", note: "알림 발송 내역 · 기한 하루 전 안내 예정 · 「다시 알리기」" },
      { slug: "SC-2610-0164/remind", name: "다시 알리기 창", who: "최상위 관리자", popup: true },
      { slug: "SC-2610-0164/uploaded", name: "상세 · 사진이 다시 올라온 뒤", who: "최상위 관리자", note: "처음 사진과 다시 올린 사진 · 운영자를 거치지 않고 채점 대기로 돌아감" },
      { slug: "SC-2610-0139", name: "상세 · 기한 지남 · 빛이 비친 사진", who: "최상위 관리자", note: "보호자가 알림톡을 읽지 않음 · 「기한 늘리기」 · 「지금 사진으로 채점」(빈 종이 상세의 돌려보내는 창과 같다)" },
      { slug: "SC-2610-0139/extend", name: "기한 늘리기 창", who: "최상위 관리자", popup: true },
      { slug: "SC-2610-0139/extended", name: "상세 · 기한을 늘린 뒤", who: "최상위 관리자", note: "늘렸다는 안내가 발송 내역에 · 다시 기다림" },
      { slug: "SC-2610-0152", name: "상세 · 확인 대기 · 빈 종이", who: "최상위 관리자", note: "다시 받으면 답을 새로 쓸 수 있게 되어 「채점으로 돌려보내기」를 권한다" },
      { slug: "SC-2610-0152/return", name: "채점으로 돌려보내는 창", who: "최상위 관리자", popup: true, note: "지금 사진으로 채점 · 사유 · 보호자에게 알릴지" },
      { slug: "SC-2610-0152/returned", name: "상세 · 채점으로 돌려보낸 뒤", who: "최상위 관리자" },
    ],
  },
  {
    id: "grading-members",
    zone: "admin2",
    name: "회원 채점 · 정오표와 채점하기 창",
    wbs: "Q.1.6",
    real: "/admin2/grading/members · /admin2/grading/members/[답안지]",
    base: "/admin2/grading/members",
    states: [
      { slug: "", name: "목록 · 채점할 답안지", who: "채점자" },
      { slug: "2026-3-0412", name: "답안지 · 정오표 · 채점 전", who: "채점자", note: "AI가 먼저 매긴 점수만 있다" },
      { slug: "2026-3-0412/grading", name: "답안지 · 정오표 · 채점 중", who: "채점자", note: "국어를 다 보고 수학을 보는 중" },
      { slug: "2026-3-0412/done", name: "답안지 · 정오표 · 채점 완료", who: "채점자", note: "부분 정답 △ · 리포트가 리포트 승인 목록에 표시된다" },
      { slug: "2026-3-0412/grade", name: "채점하기 창 · 객관식", who: "채점자", popup: true, note: "응시 화면과 같은 틀 · 오른쪽 아래 점수 칸" },
      { slug: "2026-3-0412/grade/lowered", name: "채점하기 창 · 점수를 낮춤", who: "채점자", popup: true, note: "2점 만점에 2점 → 1점" },
      { slug: "2026-3-0412/grade/essay", name: "채점하기 창 · 논술형", who: "채점자", popup: true, note: "긴 글" },
      { slug: "2026-3-0412/grade/photo", name: "채점하기 창 · 사진 답안", who: "채점자", popup: true, note: "AI는 채점하지 않는다 · 점수 칸 아래 「알아볼 수 없음」" },
      { slug: "2026-3-0412/grade/unreadable", name: "채점하기 창 · 사진 답안 · 알아볼 수 없음", who: "채점자", popup: true, note: "수학 3번에 흐린 사진을 낸 답안지 · 이유 · 운영자에게 남길 말 · 이동판에 붉게 「운영자 확인」" },
      { slug: "2026-3-0412/held", name: "답안지 · 정오표 · 사진 답안을 운영자 확인으로 넘긴 뒤", who: "채점자", note: "「운영자 확인」 탭 · 채점 칸 · 응시 판의 안내 · 채점 중" },
      { slug: "2026-3-0412/held/done", name: "답안지 · 정오표 · 운영자 확인 1문항만 남음", who: "채점자", note: "나머지를 모두 확인해도 채점이 끝나지 않고 리포트가 만들어지지 않는다" },
      { slug: "2026-3-0412/grade/written", name: "채점하기 창 · 서술형", who: "채점자", popup: true, note: "3점 만점" },
      { slug: "2026-3-0412/grade/drawing", name: "채점하기 창 · 그리기", who: "채점자", popup: true },
      { slug: "2026-3-0412/grade/short", name: "채점하기 창 · 단답형", who: "채점자", popup: true, note: "묶인 두 문항" },
      { slug: "2026-3-0412/grade/last", name: "채점하기 창 · 마지막 문항", who: "채점자", popup: true, note: "「확인하고 마치기」" },
      { slug: "2026-3-0412/grade/match", name: "채점하기 창 · 선 잇기", who: "채점자", popup: true, note: "선 잇기 문항이 든 시험지 · 기계가 먼저 채점 · 선의 색으로 맞고 틀린 것이 보인다" },
      { slug: "2026-3-0412/grade/slots", name: "채점하기 창 · 답 칸 표시로 쓴 문항", who: "채점자", popup: true, note: "괄호 자리의 짧은 칸 · 「이유를 쓰시오」 아래 쓰는 칸에 낸 답이 그 자리에 · 예시 답은 칸 이름(정답 1 · 서술형 1)으로" },
    ],
  },
  {
    id: "report-approval",
    zone: "admin2",
    name: "리포트 승인 · 채점 완료 뒤 자동 발행",
    wbs: "v4/new/11 · v4/new/12",
    real: "/admin2/reports/approval · /admin2/reports/approval/[리포트]",
    base: "/admin2/reports/approval",
    states: [
      { slug: "", name: "목록 · 발행 예정", who: "최상위 관리자", note: "채점이 끝난 답안지의 리포트만 · 스케줄러는 값만 표시하고 「스케줄러에서 변경」" },
      { slug: "saved", name: "목록 · 스케줄러를 3일로 줄인 뒤", who: "최상위 관리자", note: "스케줄러 화면에서 저장한 뒤 — 예정일이 당겨지고, 지난 4건이 발행됨" },
      { slug: "check", name: "목록 · 확인 필요", who: "최상위 관리자", note: "검토가 필요한 표현이 있어 자동 발행에서 빠진 리포트" },
      { slug: "done", name: "목록 · 발행 완료", who: "최상위 관리자", note: "자동 발행 · 직접 발행" },
      { slug: "all", name: "목록 · 전체", who: "최상위 관리자", note: "발행 예정 · 확인 필요 · 발행 완료를 한 표에" },
      { slug: "empty", name: "목록 · 발행을 기다리는 리포트 없음", who: "최상위 관리자" },
      { slug: "RP-2026-3-0474", name: "상세 · 발행 예정", who: "최상위 관리자", note: "예정일 아침에 자동 발행 · 「지금 발행」 · 조립 내역(규칙마다 넣은 문단과 근거)" },
      { slug: "RP-2026-3-0474/publish", name: "지금 발행 확인 창", who: "최상위 관리자", popup: true },
      { slug: "RP-2026-3-0474/published", name: "상세 · 직접 발행한 뒤", who: "최상위 관리자" },
      { slug: "RP-2026-3-0474/auto", name: "상세 · 자동으로 발행된 뒤", who: "최상위 관리자", note: "아무도 누르지 않았다" },
      { slug: "RP-2026-3-0474/preview", name: "리포트 보기 창", who: "최상위 관리자", popup: true, note: "회원이 받는 모습" },
      { slug: "RP-2026-3-0474/preview/edit", name: "리포트 보기 창 · 고치는 중", who: "최상위 관리자", popup: true },
      { slug: "RP-2026-3-0474/preview/edit/leave", name: "리포트 보기 창 · 고치다가 닫으려 할 때", who: "최상위 관리자", popup: true, note: "고친 것을 버릴지 묻는 창" },
      { slug: "RP-2026-3-0467", name: "상세 · 확인 필요", who: "최상위 관리자", note: "사람이 고친 문단에 검토가 필요한 표현 · 자동 발행에서 빠짐 · 「지금 발행」이 눌리지 않는다" },
      { slug: "RP-2026-3-0467/fix", name: "리포트 보기 창 · 검토가 필요한 표현", who: "최상위 관리자", popup: true, note: "막는 표현이 문단 아래에 표시된다" },
      { slug: "RP-2026-3-0467/fixed", name: "상세 · 표현을 고친 뒤", who: "최상위 관리자", note: "예정일이 지나 다음 자동 발행 때 나간다" },
    ],
  },
  {
    id: "report-rules",
    zone: "admin2",
    name: "조립 규칙 · 채점 결과가 리포트가 되는 기준",
    wbs: "v4/new/11 · 사이트맵 ADM-08-4",
    real: "/admin2/reports/rules",
    base: "/admin2/reports/rules",
    states: [
      { slug: "", name: "조립 규칙", who: "최상위 관리자", note: "표본 — 한 축이 뚜렷한 학생 · 규칙 7개 가운데 6개가 문단을 넣는다" },
      { slug: "preview", name: "리포트 미리 보기 창", who: "최상위 관리자", popup: true, note: "표본을 지금 규칙으로 조립하면 회원이 받는 모습" },
      { slug: "sample/gap", name: "표본 · 전체 점수는 낮고 한 축만 높은 학생", who: "최상위 관리자", note: "교차 셀 「학력 부진 × 재능 강세」의 문구가 들어간다" },
      { slug: "sample/even", name: "표본 · 세 축이 고른 학생", who: "최상위 관리자", note: "낮은 축 문단이 빠지고 · 5학년 문구가 없어 3학년 문구로 대체" },
      { slug: "sample/low", name: "표본 · 모든 축이 낮게 나온 학생", who: "최상위 관리자", note: "가장 높은 축도 L1 구간의 문구를 받는다" },
      { slug: "sample/single", name: "표본 · 한 과목만 응시한 학생", who: "최상위 관리자", note: "견줄 축이 없어 낮은 축 · 교차 해석이 빠진다" },
      { slug: "edit/cut", name: "발현 밴드 컷을 고치는 중", who: "최상위 관리자", note: "L3 컷 75 → 80 · 저장하면 발행 전 7건 가운데 2건이 달라진다는 안내" },
      { slug: "edit/rule", name: "규칙을 고치는 중", who: "최상위 관리자", note: "낮은 축의 점수 차 10 → 20 · 「집에서 해 볼 것」 꺼짐" },
      { slug: "edit/cell", name: "교차 셀의 문구를 고치는 중", who: "최상위 관리자", note: "칸을 열어 리포트 제목 · 문구 · 다음 단계를 고친다" },
      { slug: "edit/invalid", name: "저장할 수 없는 값", who: "최상위 관리자", note: "L2 컷이 L3 컷보다 높다 · 저장이 잠긴다" },
      { slug: "edit/leave", name: "저장하지 않고 나가려 할 때 묻는 창", who: "최상위 관리자", popup: true, note: "계속 편집 · 저장하지 않고 나가기 · 저장하고 나가기" },
      { slug: "saved", name: "저장한 뒤", who: "최상위 관리자", note: "마지막 변경이 적히고 표본의 문단이 새 컷을 따른다" },
    ],
  },
  {
    id: "report-templates",
    zone: "admin2",
    name: "해석 템플릿 · 고친 문구가 들어가는 리포트의 범위",
    wbs: "v4/new/11 · 사이트맵 ADM-08-1",
    real: "/admin2/reports/templates · /admin2/reports/templates/[칸]",
    base: "/admin2/reports/templates",
    states: [
      { slug: "", name: "목록", who: "최상위 관리자", note: "학년 · 항목 · 재능 축 · 발현 밴드마다 한 칸" },
      { slug: "add", name: "템플릿 추가 창", who: "최상위 관리자", popup: true, note: "「문구를 채우면 발행을 기다리는 리포트부터 들어갑니다」" },
      { slug: "add/filled", name: "템플릿 추가 창 · 입력 완료", who: "최상위 관리자", popup: true },
      { slug: "top-e4-language-L3", name: "한 칸 · 기본 문구", who: "최상위 관리자", note: "강하게 나타난 축 · 초등 4학년 · 언어 · L3" },
      { slug: "top-e4-language-L3/edit", name: "한 칸 · 고치는 중", who: "최상위 관리자", note: "저장 줄의 안내 — 발행을 기다리는 리포트와 앞으로 조립하는 리포트에 들어간다" },
      { slug: "top-e4-language-L3/blocked", name: "한 칸 · 금지 표현", who: "최상위 관리자", note: "저장이 잠긴다" },
      { slug: "top-e4-language-L3/edited", name: "한 칸 · 저장한 뒤", who: "최상위 관리자", note: "「수정됨」 · 「기본 문구로 되돌리기」" },
      { slug: "top-e4-language-L3/edited/again", name: "한 칸 · 다시 고쳐 저장한 뒤", who: "최상위 관리자", note: "앞에 저장한 글이 수정 이력에 남는다" },
    ],
  },
  {
    id: "privacy",
    zone: "admin2",
    name: "개인정보 관리 · 「개인정보 파기」로 가는 버튼과 안내",
    wbs: "Q3 6.14",
    real: "/admin2/privacy · /admin2/privacy/[회원]",
    base: "/admin2/privacy",
    states: [
      { slug: "", name: "목록 · 전체", who: "최상위 관리자", note: "머리 오른쪽의 「개인정보 파기 6」 — 예전 이름은 「파기 스케줄러」" },
      { slug: "withdrawn", name: "목록 · 동의 철회", who: "최상위 관리자" },
      { slug: "guardian", name: "목록 · 법정대리인 없음", who: "최상위 관리자" },
      { slug: "M-20633", name: "상세 · 파기 대기", who: "최상위 관리자", note: "「파기는 「개인정보 파기」에서 실행합니다」" },
      { slug: "M-20391", name: "상세 · 파기 완료", who: "최상위 관리자", note: "이력에 파기 한 줄 · 파기 사유" },
    ],
  },
  {
    id: "item-preview",
    zone: "admin2",
    name: "문항 미리보기 · 독립 문항과 선 잇기",
    wbs: "없음",
    real: "/admin2/items/[문항] (미리보기 창)",
    base: "/admin2/items/preview",
    states: [
      { slug: "", name: "독립 문항 · 객관식", who: "검토자", popup: true, note: "지문이 없으면 문항만 가운데 한 칸에 · 정답과 해설 켬" },
      { slug: "plain", name: "독립 문항 · 정답과 해설 끔", who: "검토자", popup: true, note: "아이가 보는 그대로" },
      { slug: "match", name: "독립 문항 · 선 잇기", who: "검토자", popup: true, note: "선을 긋는 칸으로 보인다 · 정답은 검수자에게만 글로" },
      { slug: "match/plain", name: "독립 문항 · 선 잇기 · 정답과 해설 끔", who: "검토자", popup: true },
    ],
  },
  /* ── 문항 출제 — 답 칸을 문항 글의 표시로 만든다(2026-10-16). 형식도 표시에서 정해진다 ── */
  {
    id: "item-slots",
    zone: "admin2",
    name: "문항 상세 · 답 칸 표시로 칸 만들기",
    wbs: "ADM-04-1",
    real: "/admin2/items/[문항]",
    base: "/admin2/items/IT-2701",
    states: [
      { slug: "", name: "쓰기 전", who: "전문가 · 출제자", note: "형식 「정해지지 않음」 · 정답 줄 자리에 표시를 쓰는 법" },
      { slug: "doc", name: "문서 편집기 · 원고를 붙여 넣은 뒤", who: "전문가 · 출제자", popup: true, note: "리본의 「답 칸」 단추 여덟 · 답이 그 자리에 적힌 원고" },
      { slug: "doc/slots", name: "문서 편집기 · 답을 골라 표시로 바꾼 뒤", who: "전문가 · 출제자", popup: true, note: "「수증기」를 골라 [정답] → [정답1: 수증기] · 모범 답 문단을 골라 {서술형} · 상태 줄 「답 칸 2개」" },
      { slug: "doc/guide", name: "문서 편집기 · 표시 안내를 편 모습", who: "전문가 · 출제자", popup: true, note: "표시 여덟 가지와 객관식 — 학생 화면 · 정답 적는 것 · 예" },
      { slug: "slots", name: "표시를 넣고 적용한 뒤 · 정답 비어 있음", who: "전문가 · 출제자", note: "문항 상자에 노란 이름표 「정답 1 · 정답 없음」 · 표시마다 정답 줄 · 형식은 서술형으로 정해짐" },
      { slug: "slots/filled", name: "칸마다 정답을 적은 뒤", who: "전문가 · 출제자", note: "이름표에 정답이 함께 · 단답 정답 여럿은 쉼표로" },
      { slug: "slots/check", name: "칸이 생기지 않는 표시", who: "전문가 · 출제자", note: "사진을 다른 표시와 함께 씀(붉은 이름표) · 원고의 문제 이름표 「[서술형 2]」는 칸으로 읽지 않음" },
      { slug: "preview", name: "미리보기 창 · 학생 화면", who: "전문가 · 출제자", popup: true, note: "괄호 자리에 짧은 칸 · 「이유를 쓰시오」 아래 쓰는 칸 · 칸마다 정답" },
      { slug: "preview/plain", name: "미리보기 창 · 정답과 해설 끔", who: "전문가 · 출제자", popup: true, note: "아이가 보는 그대로" },
      { slug: "preview/types", name: "미리보기 창 · 유형 아홉 가지", who: "전문가 · 출제자", popup: true, note: "단답형 · OX · 선택형 · 서술형 · 논술형 · 그리기 · 사진 · 선 잇기 · 객관식" },
      { slug: "types/short", name: "유형 · 단답형 [정답1]", who: "전문가 · 출제자", note: "정답 여럿은 쉼표로 · 단위" },
      { slug: "types/ox", name: "유형 · OX [OX1]", who: "전문가 · 출제자", note: "한 문항에 OX 칸 둘" },
      { slug: "types/pick", name: "유형 · 선택형 [선택1]", who: "전문가 · 출제자", note: "고를 것과 그중 정답" },
      { slug: "types/write", name: "유형 · 서술형 {서술형1}", who: "전문가 · 출제자", note: "예시 답" },
      { slug: "types/essay", name: "유형 · 논술형 {논술형1}", who: "전문가 · 출제자", note: "예시 답 · 학생 화면은 긴 글 칸과 글자 수" },
      { slug: "types/draw", name: "유형 · 그리기 {그리기1}", who: "전문가 · 출제자", note: "밑그림 · 채점 메모 · 비워 두어도 됨" },
      { slug: "types/photo", name: "유형 · 사진 {사진1}", who: "전문가 · 출제자", note: "한 문항에 하나, 다른 표시 없이" },
      { slug: "types/match", name: "유형 · 선 잇기 {선잇기1}", who: "전문가 · 출제자", note: "왼쪽 · 오른쪽 항목과 정답인 선" },
      { slug: "types/choice", name: "유형 · 객관식 ① ② ③ …", who: "전문가 · 출제자", note: "표시 없이 줄 맨 앞의 보기 번호로 정해짐" },
      { slug: "legacy", name: "예전 방식으로 만든 문항 · 승인됨", who: "전문가 · 출제자", note: "잠긴 문항은 지금 칸을 요약만 한다 — 응시 기록의 칸 차례를 지키려고 옮기지 않는다" },
      { slug: "legacy/converted", name: "그 문항을 새 버전으로 수정한 판", who: "전문가 · 출제자", note: "열자마자 표시로 옮겨져 있다 · 문장 속 괄호 → ( [정답1] ) ( [정답2] ) · 「이유」 칸 → {서술형1} · 적어 둔 정답은 그대로" },
    ],
  },
  /* ── 세트를 「새 버전으로 수정」한 판 — 예전 방식의 칸이 열자마자 표시로 옮겨져 있다(2026-10-16) ── */
  {
    id: "item-slots-set",
    zone: "admin2",
    name: "세트 문항 상세 · 새 버전으로 수정한 판(표시로 옮겨짐)",
    wbs: "ADM-04-1",
    real: "/admin2/items/[문항]",
    base: "/admin2/items/IT-2629",
    states: [
      { slug: "", name: "세트 · 문항 목록", who: "전문가 · 출제자", note: "승인된 세트(IT-SET-04 · 영월 한반도 지형)의 새 버전 · 유형 칸은 표시에서 정해진 형식" },
      { slug: "q1", name: "문항 1 · 문장 속 괄호와 이유", who: "전문가 · 출제자", note: "강물은 ( [정답1] )보다 ( [정답2] )에서 … · ○ 이유 : {서술형1} · 정답 A · B가 그대로" },
      { slug: "q2", name: "문항 2 · 흐르는 방향과 이유", who: "전문가 · 출제자", note: "○ 강물이 흐르는 방향 : 강물은 ( [정답1] )에서 ( [정답2] )쪽으로 흐른다." },
      { slug: "q3", name: "문항 3 · 이유와 그림(비워 두어도 됨)", who: "전문가 · 출제자", note: "{서술형1} · {그리기1}" },
      { slug: "q4", name: "문항 4 · 그림 둘", who: "전문가 · 출제자", note: "{그리기1} · {그리기2} · 밑그림이 그대로 · 형식은 이미지 첨부" },
      { slug: "preview", name: "미리보기 창 · 세트 학생 화면", who: "전문가 · 출제자", popup: true, note: "왼쪽 지문 · 오른쪽 문항 1~4 — 괄호 자리 칸 · 이유 칸 · 그림 칸" },
    ],
  },
  /* ── 문항 상세에 원안지 양식(10.22)의 항목을 얹음(2026-10-28) — 화면 모양은 그대로 ── */
  {
    id: "item-card",
    area: "design2",
    zone: "admin2",
    name: "문항 상세 · 원안지 양식(10.22) 항목",
    wbs: "ADM-04-1",
    real: "/admin2/items/[문항]",
    base: "/admin2/items/IT-2702",
    states: [
      { slug: "", name: "빈 문항", who: "전문가 · 출제자", note: "새 문항 — 인지단계 네 개 중 하나 고르기 · 대상·교과·단원 한 줄(단원을 고르면 성취기준 코드가 들어감), Tag B 재능 · 하위요소코드는 직접 적음 · 그림·삽화 사양은 처음부터 그림 없음 · 새 칸: NCIC · 2022 확인, 그림·삽화 사양, 불인정 예, 이 문항의 특성" },
      { slug: "filled", name: "채운 문항", who: "전문가 · 출제자", note: "원안지의 예시 문항(3학년 국어 「빗방울 악단」 S1)을 칸마다 적은 뒤 — 안내가 모두 사라짐 · 배점 2점" },
      { slug: "figure", name: "그림 있음 · 확인 칸이 남음", who: "전문가 · 출제자", note: "그림 있음 아래 세 칸 중 둘만 짚음 — 체크리스트 마지막 줄에 경고, 검수로 제출이 꺼짐" },
      { slug: "checked", name: "Ⅱ. 체크리스트 · 열두 줄 확인", who: "전문가 · 출제자", note: "원안지의 열두 줄 · 위 12항을 모두 확인하였음 · 검수로 제출이 켜짐" },
      { slug: "set", name: "세트 · 문항 목록", who: "전문가 · 출제자", note: "지시문 · 보기·지문(시) · 문항 1 ~ 4 · 체크리스트는 세트 통째로 한 벌" },
      { slug: "set/q1", name: "세트 · 문항 1 (S1)", who: "전문가 · 출제자", note: "목록에서 들어간 문항 — 원래 화면 그대로 분류 · 문항 판" },
      { slug: "set/q4", name: "세트 · 문항 4 (S4)", who: "전문가 · 출제자", note: "{서술형1} 표시로 서술형 · 배점 6점 · 나머지 칸은 비어 있음" },
    ],
  },
  /* ── CBT 응시 화면(2026-10-28) — 문항 체크 · 문항 이동판 · 하단 바 · 화면 설정. 세 갈래가 같은 틀이다 ── */
  {
    id: "cbt-precheck",
    area: "design2",
    zone: "exam",
    name: "CBT · 응시 전 점검(듣기 · 말하기 · 화면 사용법)",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/paid/[과목] · free · trial (표지 앞)",
    base: "/exam/session/check",
    states: [
      { slug: "", name: "1 시작 전 안내", who: "학생 · 유료", note: "준비할 것 다섯과 제한 시간 · 위 단계 목록을 눌러 아무 단계로 · 아래 바: 이전 · 다음 · 오른쪽 끝 「건너뛰기」(점검 없이 표지로) · 회원 무료 진단도 같다" },
      { slug: "listen", name: "2 듣기 점검 · 듣기 전", who: "학생 · 유료", note: "「소리 듣기」 — 문항의 듣기와 같은 재생기로 안내 음성(public/audio/check/sound-check.wav)" },
      { slug: "listen/ok", name: "2 듣기 점검 · 잘 들려요", who: "학생 · 유료" },
      { slug: "listen/no", name: "2 듣기 점검 · 안 들려요", who: "학생 · 유료", note: "해 볼 것 네 줄 · 그래도 「다음」으로 넘어갈 수 있다" },
      { slug: "speak", name: "3 말하기 점검 · 시작 전", who: "학생 · 유료", note: "문장을 소리 내어 읽으면 받아 적은 글이 보인다 — 응시 화면의 음성 입력과 같은 방식" },
      { slug: "speak/listening", name: "3 말하기 점검 · 듣는 중", who: "학생 · 유료" },
      { slug: "speak/ok", name: "3 말하기 점검 · 글로 입력됨", who: "학생 · 유료" },
      { slug: "speak/error", name: "3 말하기 점검 · 마이크가 막혀 있음", who: "학생 · 유료" },
      { slug: "speak/unsupported", name: "3 말하기 점검 · 음성 입력을 쓸 수 없는 브라우저", who: "학생 · 유료" },
      { slug: "guide", name: "4 화면 사용법", who: "학생 · 유료", note: "응시 화면 축소 그림에 번호 ①~⑥ — 자료 · 문항과 체크 · 문항 이동 · 화면 설정 · 이전 · 다음 · 제출하기" },
      { slug: "confirm", name: "5 마지막 확인 · 점검 결과가 미리 짚힘", who: "학생 · 유료", note: "들렸음 · 말하기 마침은 앞 단계 결과로 짚혀 있다 · 다섯 줄을 모두 짚어야 「확인 완료」" },
      { slug: "confirm/done", name: "5 마지막 확인 · 모두 짚음", who: "학생 · 유료", note: "「확인 완료」를 누르면 표지(문항지 첫 장) — 아래 「CBT · 회원 표지」" },
      { slug: "trial", name: "셋트 · 1 시작 전 안내", who: "사용자 · 로그인 전", note: "제한 시간 줄이 없다" },
      { slug: "trial/confirm", name: "셋트 · 5 마지막 확인", who: "사용자 · 로그인 전", note: "시간 · 응시 기회 대신 「나가면 처음 화면으로」 · 「다 풀면 제출하기」" },
    ],
  },
  {
    id: "cbt-cover",
    area: "design2",
    zone: "exam",
    name: "CBT · 회원 표지(문항지 첫 장)",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/paid/[과목] · free (응시 전 점검 다음)",
    base: "/exam/session/cover",
    states: [
      { slug: "", name: "유료 진단 · 수학 제2교시", who: "학생 · 유료", note: "응시 전 점검을 마치거나 건너뛴 뒤 · 학년 · 이름 · ID · 응시 과목 · 「진단 시작」을 누르면 전체화면으로 바뀌고 시간이 흐른다" },
      { slug: "free", name: "무료 진단 · 제1교시", who: "학생 · 무료", note: "과목 칸 대신 「무료 응시」 · 국어 · 수학 · 과학을 한 번에 이어서 푼다는 줄" },
    ],
  },
  {
    id: "cbt-trial",
    area: "design2",
    zone: "exam",
    name: "CBT · 비회원 셋트",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/trial/[회차]/[학년]",
    base: "/exam/session/trial",
    states: [
      { slug: "", name: "응시 중 · 체크 없음", who: "사용자 · 로그인 전", note: "문항 번호 위 「체크」 · 이동판은 푼 문항 검정, 안 푼 문항 옅은 회색, 점선은 가입 후 · 하단 바: 톱니바퀴 · 이전 · 다음 · 제출하기 · 머리에 시계와 나가기가 없다" },
      { slug: "marked", name: "문항을 체크한 뒤", who: "사용자 · 로그인 전", note: "번호 칸 귀퉁이에 체크 표시 · 판 아래 체크한 문항 수 · 잠긴 번호는 셈에서 빠진다" },
      { slug: "settings", name: "화면 설정 창", who: "사용자 · 로그인 전", note: "글자 크기 · 바탕색, 맨 아래 「나가기」" },
      { slug: "exit", name: "나가기 확인 창", who: "사용자 · 로그인 전", popup: true },
      { slug: "left", name: "나간 뒤 · 표지로 돌아옴", who: "사용자 · 로그인 전", note: "답은 창을 닫기 전까지 남는다" },
      { slug: "done", name: "제출한 뒤 · 가입 권유", who: "사용자 · 로그인 전", note: "「셋트 마치기」가 아니라 「제출하기」 — 누르면 확인 창 없이 이 화면으로" },
    ],
  },
  {
    id: "cbt-free",
    area: "design2",
    zone: "exam",
    name: "CBT · 회원 무료 진단",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/free",
    base: "/exam/session/free",
    states: [
      { slug: "", name: "응시 중 · 체크 없음", who: "학생 · 무료", note: "이동판을 과목(국어 · 수학 · 과학)으로 갈라 세운다 · 판 아래 안내 문구 없음" },
      { slug: "marked", name: "문항을 체크한 뒤", who: "학생 · 무료" },
      { slug: "settings", name: "화면 설정 창", who: "학생 · 무료" },
      { slug: "submit", name: "제출 확인 창", who: "학생 · 무료", popup: true, note: "하단 바 오른쪽 끝 「제출하기」를 누른 뒤 — 어느 문항에서든 낼 수 있다" },
      { slug: "exit", name: "나가기 확인 창", who: "학생 · 무료", popup: true, note: "화면 설정의 「나가기」를 누른 뒤" },
      { slug: "left", name: "나간 뒤 · 남은 기회 있음", who: "학생 · 무료" },
      { slug: "left/none", name: "나간 뒤 · 남은 기회 없음", who: "학생 · 무료" },
    ],
  },
  {
    id: "cbt-paid",
    area: "design2",
    zone: "exam",
    name: "CBT · 회원 유료 진단",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/paid/[과목]",
    base: "/exam/session/paid",
    states: [
      { slug: "", name: "응시 중 · 체크 없음", who: "학생 · 유료", note: "지금 문항의 「체크」를 누르면 다음 상태로" },
      { slug: "marked", name: "문항을 체크한 뒤", who: "학생 · 유료", note: "푼 문항 · 건너뛴 문항 · 지금 문항 셋을 체크 — 체크한 문항 3" },
      { slug: "settings", name: "화면 설정 창", who: "학생 · 유료", note: "글자 크기(보통 · 크게 · 아주 크게) · 바탕색(흰색 · 미색), 맨 아래 「나가기」" },
      { slug: "large", name: "글자 크게 · 미색 바탕", who: "학생 · 유료", note: "자료 칸과 문항 칸의 글자만 커진다 · 문항 이동판 · 하단 바는 그대로" },
      { slug: "submit", name: "제출 확인 창", who: "학생 · 유료", popup: true },
      { slug: "exit", name: "나가기 확인 창", who: "학생 · 유료", popup: true, note: "화면 설정의 「나가기」를 누른 뒤 — 머리의 「나가기」는 걷었다" },
      { slug: "left", name: "나간 뒤 · 남은 기회 있음", who: "학생 · 유료" },
      { slug: "left/none", name: "나간 뒤 · 남은 기회 없음", who: "학생 · 유료" },
    ],
  },
  {
    id: "cbt-reflect",
    area: "design2",
    zone: "exam",
    name: "CBT · 제출한 뒤 해석 작성(자가성찰)",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/paid/[과목] · free (제출한 뒤)",
    base: "/exam/session/paid/reflect",
    states: [
      { slug: "", name: "제출 직후 · 해석을 쓸지 묻는 창", who: "학생 · 유료", popup: true, note: "회원 무료 진단도 같다" },
      { slug: "again", name: "「안 하기」를 누른 뒤 · 한 번 더 권함", who: "학생 · 유료", popup: true },
      { slug: "later", name: "나중에 하기로 한 뒤", who: "학생 · 유료", note: "「지금 해석 쓰기」 · 「창 닫기」" },
      { slug: "write", name: "해석 작성 · 고른 문항", who: "학생 · 유료", note: "응시 화면과 같은 틀 — 낸 답은 잠기고 아래에 해석 칸 · 하단 바는 톱니바퀴 · 이전 · 다음 · 「해석 제출하기」 · 응시 때 체크한 표시가 이동판에 남는다" },
      { slug: "write/picked", name: "해석 작성 · 이유를 고른 뒤", who: "학생 · 유료", note: "남긴 문항은 이동판에서 검정 · 「작성함」" },
      { slug: "write/blank", name: "해석 작성 · 답하지 않은 문항", who: "학생 · 유료", note: "「왜 풀지 못했는지 알려 주세요」 · 고를 이유가 달라진다" },
      { slug: "write/settings", name: "해석 작성 · 화면 설정 창", who: "학생 · 유료", note: "맨 아래가 「나가기」가 아니라 「나중에 이어서 하기」" },
      { slug: "done", name: "해석까지 낸 뒤", who: "학생 · 유료" },
    ],
  },
  /* ── 내 진단 · 진단 한 건의 응시 현황을 표 대신 카드로(2026-10-28 사용자 물음) ── */
  {
    id: "student-exam-cards",
    area: "design2",
    zone: "student",
    name: "내 진단 · 진단 한 건 · 응시 현황 카드",
    wbs: "v4/new/32 · v4/new/20",
    real: "/student/exams/[회차]/[학년]",
    base: "/student/exams",
    states: [
      { slug: "2026-4/e4", name: "시작 전", who: "학생 · 유료", note: "과목 카드 셋 — 과목 이름과 진행 상태 딱지 · 문항 수와 제한 시간 · 푼 문항 막대 · 「진단 시작」 · 이미지 없음 · 설문 제출 현황 표는 없다" },
      { slug: "2026-4/e4/doing", name: "한 과목 제출 · 한 과목 푸는 중", who: "학생 · 유료", note: "국어 해석 미작성(「해석 작성」) · 수학 진행중 5/11(「이어서 풀기」) · 과학 미시작" },
      { slug: "2026-4/e4/submitted", name: "과목을 모두 제출", who: "학생 · 유료", note: "「제출 완료」가 눌린다 — 누르면 설문을 확인하는 창" },
      { slug: "2026-4/e4/final/missing", name: "제출 완료 확인 창 · 학부모 설문이 빠짐", who: "학생 · 유료", popup: true, note: "학생 · 학부모 설문을 냈는지만 확인 · 「지금 설문하기」 · 빠져도 제출할 수 있다" },
      { slug: "2026-4/e4/final", name: "제출 완료 확인 창 · 설문을 모두 냄", who: "학생 · 유료", popup: true },
      { slug: "2026-4/e4/free", name: "무료 진단 · 시작 전", who: "학생 · 무료", note: "시험 하나라 카드 한 장 — 줄을 다 차지하지 않고 세 칸 중 한 칸 크기" },
      { slug: "2026-4/e4/free/submitted", name: "무료 진단 · 20문항 제출", who: "학생 · 무료" },
      { slug: "2026-4/e4/guardian", name: "보호자가 학생 접속코드로 들어옴", who: "보호자", note: "카드 단추가 「열람 불가」" },
    ],
  },
  /* ── 학생 홈 · 대시보드 — 위에 진단을 몇 번 봤는지, 아래에 지금까지 본 진단 목록(2026-11-09 사용자 요청) ── */
  {
    id: "student-dashboard",
    area: "design3",
    zone: "student",
    name: "학생 홈 · 대시보드",
    wbs: "ACC-03",
    real: "/student",
    base: "/student",
    states: [
      { slug: "", name: "본 진단이 있음", who: "학생", note: "위에 본 진단 수 · 결과 받은 진단 · 응시 중인 진단 · 아래에 지금까지 본 진단 목록" },
      { slug: "empty", name: "아직 본 진단이 없음", who: "학생", note: "숫자는 모두 0 · 목록 자리에 「진단 접수하기」" },
    ],
  },
  /* ── 진단 접수 · 응시료로 거르기 — 검색 칸에 전체 · 무료 · 유료 체크 단추(2026-11-09 사용자 요청) ── */
  {
    id: "student-apply-fee",
    area: "design3",
    zone: "student",
    name: "진단 접수 · 응시료 조회 조건",
    wbs: "v4/new/22",
    real: "/student/apply",
    base: "/student/apply",
    states: [
      { slug: "", name: "응시료 · 전체", who: "학생", note: "검색 칸 맨 앞에 전체 · 무료 · 유료 — 누르면 바로 걸린다" },
      { slug: "free", name: "응시료 · 무료만", who: "학생", note: "응시료 칸이 「무료」인 진단 · 목록 머리에 「· 무료」" },
      { slug: "paid", name: "응시료 · 유료만", who: "학생" },
    ],
  },
  /* ── 학생·접속코드 — 관리자가 학생을 직접 만든다: 한 명씩 · 명단 파일(2026-11-09 사용자 요청) ── */
  {
    id: "admin-students-create",
    area: "design3",
    zone: "admin2",
    name: "학생·접속코드 · 학생 등록 (한 명씩 · 명단 파일)",
    wbs: "ADM-02-1",
    real: "/admin2/students",
    base: "/admin2/students",
    states: [
      { slug: "", name: "목록", note: "머리에 「명단 파일로 등록」 · 「+ 학생 등록」" },
      { slug: "new", name: "학생 등록 창 · 빈 양식", popup: true, note: "이름 · 생년월일 · 학교 · 학년 · 등록 경로 · 보호자 연결(기본 「연결 안 함」) · 만들어질 접속코드" },
      { slug: "new/filled", name: "학생 등록 창 · 채운 양식", popup: true, note: "설문 응답으로 받은 학생 · 보호자 없이" },
      { slug: "new/guardian", name: "학생 등록 창 · 새 보호자 만들기", popup: true, note: "보호자 이름 · 휴대전화 — 보호자 회원도 함께 만든다" },
      { slug: "new/done", name: "등록 완료 창", popup: true, note: "접속코드 크게 · 코드 복사 · 안내문 인쇄 · 「한 명 더 등록」" },
      { slug: "bulk", name: "명단 파일 창 · 올리기 전", popup: true, note: "양식 CSV · 엑셀 · 칸(필수 넷 · 보호자 둘) · 끌어 놓는 자리" },
      { slug: "bulk/review", name: "명단 파일 창 · 명단 확인", popup: true, note: "12줄 — 틀린 줄 2(빠짐) · 이미 있는 학생 의심 1(「그래도 등록」) · 줄마다 만들어질 접속코드" },
      { slug: "bulk/done", name: "명단 파일 창 · 등록 완료", popup: true, note: "9명 · 접속코드 명단 CSV · 엑셀 다운로드" },
      { slug: "created", name: "목록 · 명단으로 만든 뒤", note: "맨 위에 방금 만든 학생 · 보호자 「연결 안 함」" },
    ],
  },
  /* ── 진단별 문항관리 · 회차 — 과목별 평가 시간 입력(2026-11-09 사용자 요청) ── */
  {
    id: "admin-forms-minutes",
    area: "design3",
    zone: "admin2",
    name: "진단별 문항관리 · 회차 · 과목별 평가 시간",
    wbs: "ADM-04-3",
    real: "/admin2/forms/[회차]",
    base: "/admin2/forms/2026-4",
    states: [
      { slug: "", name: "기본 시간", note: "회차 제목 아래 · 과목 탭 위에 과목마다 「□□ 분」 · 누르면 10 · 20 · 30 · 40 · 45 · 50 · 60 · 90 · 120분 고르개 · 탭에도 시간" },
      { slug: "edited", name: "고친 뒤 · 저장 전", note: "국어 30분 · 과학 90분 — 바뀐 칸 테두리 · 「되돌리기」 · 「시간 저장」" },
      { slug: "saved", name: "저장한 뒤", note: "머리에 「국어 30분 · 수학 40분 · 과학 90분 · 합계 160분」 · 회차 기록에 남음" },
      { slug: "error", name: "범위를 벗어난 값", note: "5분 ~ 180분 · 「시간 저장」이 막힌다" },
      { slug: "open", name: "응시 진행중인 회차에서 고침", note: "이미 시작한 학생의 시간은 그대로라는 안내" },
    ],
  },
  /* ── 설문 관리(ADM-14) — 9월 27일 옛 콘솔과 함께 사라졌던 화면을 /admin2에 다시 세움(2026-10-28) ── */
  {
    id: "survey-admin",
    area: "design2",
    zone: "admin2",
    name: "설문 관리 · 설문지",
    wbs: "ADM-14",
    real: "/admin2/surveys · /admin2/surveys/[갈래-학년대]",
    base: "/admin2/surveys",
    states: [
      { slug: "", name: "목록", who: "최상위 관리자", note: "설문지를 계속 새로 만들고 지난 것도 남긴다 — 2026 설문지 열다섯(응답자 셋 × 학년대 다섯 — 초1~2 · 초3~4 · 초5~6 · 중1~3 · 고1~3, 사용 중) · 2025 학부모 설문지 둘(보관) · 응답자 · 학년대 · 사용 · 응답 방식 · 문항 · 판 · 발행하지 않은 수정 · 「새 설문지」" },
      { slug: "new", name: "새 설문지 창 · 기본 양식", who: "최상위 관리자", popup: true, note: "이름 · 응답자 · 학년대 · 어디서 시작할까요(기본 양식 = 그 응답자의 재능진단 설문지 v1.0 그대로 / 빈 양식 / 있는 설문지 복사) · 만든 설문지는 보관으로 시작" },
      { slug: "new/blank", name: "새 설문지 창 · 빈 양식", who: "최상위 관리자", popup: true, note: "표지 · 안내 · 구역은 같고 문항만 비어 있음" },
      { slug: "new/copy", name: "새 설문지 창 · 2026 설문지를 복사해 2027 만들기", who: "최상위 관리자", popup: true },
      { slug: "edited", name: "목록 · 발행하지 않은 수정이 있음", who: "최상위 관리자", note: "학부모 초3~4에 수정 3곳" },
      { slug: "linked", name: "목록 · 외부 설문 링크로 받는 설문", who: "최상위 관리자", note: "응답 방식 칸 · 응답 방식 거르개" },
      { slug: "guardian-e34/copy", name: "상세 · 「복사해 새로 만들기」 창", who: "최상위 관리자", popup: true, note: "이 설문지를 고른 채 열림 · 이름 「… 복사」" },
      { slug: "SVD-2025-G34", name: "보관한 설문지 상세(2025 학부모 설문지)", who: "최상위 관리자", note: "「보관」 · 「이 설문지 사용하기」 · 고치고 발행해도 응답자 화면은 그대로" },
      { slug: "SVD-2025-G34/use", name: "「이 설문지 사용하기」 창", who: "최상위 관리자", popup: true, note: "사용 중 — 「2026 학부모 설문지」 → 「2025 학부모 설문지」 · 지금 쓰는 것은 보관으로 · 사유" },
      { slug: "SVD-2027-G34", name: "빈 양식으로 막 만든 설문지 · 설문 양식", who: "최상위 관리자", note: "구역 넷이 문항 없이 섬 · 「문항이 없어 응답자에게 보이지 않습니다」 · 탭은 화면 안에서 옮김" },
      { slug: "SVD-2027-G34/detail", name: "빈 양식으로 막 만든 설문지 · 상세 설문", who: "최상위 관리자", note: "구역마다 「+ 이 구역에 … 문항 추가」" },
      { slug: "guardian-e34", name: "상세 · 설문 양식", who: "최상위 관리자", note: "응답자 창의 차례 — 응답 방식 · 1. 표지(제목 · 응답자 · 안내문) · 2. 응답 방법(5점 눈금 · 고지 문구) · 3. 구역 구성(이름 · 묻는 방식 · 도움말 · 차례 · 삭제 · 「+ 5점 척도 / 모두 고르기 / 서술 구역」)" },
      { slug: "guardian-e34/detail", name: "상세 · 상세 설문", who: "최상위 관리자", note: "구역마다 문항 카드 — 척도(번호 · 측정 역량 · 문항 글 · 눈금) · 모두 고르기(질문 · 보기 하나씩) · 서술(질문 · 도움말 · 예시글) · 구역 안에서 차례 옮기기 · 다른 구역으로 보내기 · 「다른 학년대에도 이 문항 쓰기」" },
      { slug: "guardian-e34/preview", name: "상세 · 미리보기", who: "최상위 관리자", note: "응답자 창과 같은 조각 · 초안(발행하면 v2) / 지금 나가는 판 v1 · 눌러 볼 수 있지만 저장하지 않음" },
      { slug: "guardian-e34/edited", name: "상세 · 고치는 중", who: "최상위 관리자", note: "발행하지 않은 수정 3곳 · 「고친 것 버리기」 · 「v2로 발행」" },
      { slug: "guardian-e34/upload", name: "상세 · 파일로 올리기", who: "최상위 관리자", note: "한 줄에 한 문항 · CSV · TXT · TSV · JSON · 읽은 것을 먼저 보여 주고 붙이기 / 바꾸기" },
      { slug: "guardian-e34/publish", name: "발행 창", who: "최상위 관리자", popup: true, note: "달라지는 것 · 짚고 넘어갈 것(측정 역량이 빈 문항 · 이미 들어온 응답) · 사유 10자 이상" },
      { slug: "guardian-e34/log", name: "상세 · 변경 기록", who: "최상위 관리자", note: "v2 발행 뒤 · 판마다 사유와 달라진 것 · 「이 판으로 되돌리기」" },
      { slug: "guardian-e34/revert", name: "되돌리기 창", who: "최상위 관리자", popup: true, note: "v1 내용을 v3로 다시 내보냄 — 번호는 되쓰지 않는다" },
      { slug: "guardian-e34/readonly", name: "상세 · 검수자가 열었을 때", who: "검수자", note: "고칠 수 없고 발행만 · 「보기만 할 수 있습니다」" },
      { slug: "guardian-e34/link", name: "응답 방식 · 외부 설문 링크로 바꾸는 중", who: "최상위 관리자", note: "구글 설문 주소 · 「열어 보기」 · 답은 이 서비스로 들어오지 않는다는 안내 · 상세 설문 · 파일 탭은 걷히고 설문 양식 · 미리보기 · 변경 기록만 · 문항은 지우지 않음" },
      { slug: "guardian-e34/link/empty", name: "응답 방식 · 주소를 아직 넣지 않음", who: "최상위 관리자" },
      { slug: "guardian-e34/link/publish", name: "외부 설문 링크로 발행하는 창", who: "최상위 관리자", popup: true, note: "응답 방식 · 링크가 달라지는 것 · 답이 리포트 점수에 들어가지 않는다는 짚을 것" },
      { slug: "guardian-e34/link/live", name: "외부 설문 링크로 나가는 중", who: "최상위 관리자", note: "v2" },
    ],
  },
  /* ── 문항 회전 · 응시 화면 보호 — 설문 관리와 함께 9월 27일 사라졌던 화면을 다시 세움(2026-10-28) ── */
  {
    id: "survey-link-popup",
    area: "design2",
    zone: "my",
    name: "설문 창 · 외부 설문 링크로 받을 때",
    wbs: "ASM-05 · ADM-14",
    real: "/survey/[갈래]",
    base: "/survey/guardian",
    states: [
      { slug: "", name: "외부 설문을 여는 창", who: "보호자", note: "「설문 열기」(새 창) · 설문에 적을 학생 이름 · 접속코드 · 다 낸 뒤 「제출했어요」 → 제출완료로 표시" },
    ],
  },
  /* ── AI 문항 출제 · 비슷한 문항 만들기(2026-10-28) ── */
  {
    id: "ai-authoring",
    area: "design2",
    zone: "admin2",
    name: "AI 문항 출제 · 비슷한 문항",
    wbs: "EXP-02-2",
    real: "/admin2/authoring (「AI 문항 출제」를 펼친 판)",
    base: "/admin2/authoring",
    states: [
      { slug: "", name: "새로 만들기", who: "최상위 관리자", note: "맨 위 「만드는 방법」 · 문항 구성 아래 고정 배점(S1 · S2 2점 · S3 4점 · S4 6점) · 분류(대상·교과·단원 · Tag A · 출제 의도 · Tag B 직접 입력 · 난이도) · 출제 지시" },
      { slug: "similar", name: "비슷한 문항 만들기 · 원본 고르기 전", who: "최상위 관리자", note: "문항 은행 표에서 체크로 여럿 고름 · 과목 · 단계 거르개 · 원본마다 1~3개씩" },
      { slug: "similar/picked", name: "비슷한 문항 만들기 · 원본 셋을 고른 뒤", who: "최상위 관리자", note: "3개 × 2개씩 = 6문항 · 고른 원본(누르면 뺌) · 「비슷한 문항 6개 만들기」 · 분류는 원본 그대로, 사람이 짚는 칸은 비움" },
    ],
  },
  {
    id: "item-bank-similar",
    area: "design2",
    zone: "admin2",
    name: "문항 은행 · 여럿 골라 비슷한 문항 만들기",
    wbs: "ADM-04 · EXP-02-2",
    real: "/admin2/items",
    base: "/admin2/items",
    states: [
      { slug: "select", name: "고르기 전", who: "최상위 관리자", note: "줄마다 체크 · 표 위 「비슷한 문항 만들기」는 고르기 전에 꺼져 있음" },
      { slug: "select/picked", name: "세 줄을 고른 뒤", who: "최상위 관리자", note: "「고른 3개로 비슷한 문항 만들기」 → AI 출제 판이 그 셋을 고른 채 열림" },
    ],
  },
  {
    id: "item-rotation",
    area: "design2",
    zone: "admin2",
    name: "문항 회전 · 앵커",
    wbs: "ADM-04-4 · ADM-04-2",
    real: "/admin2/rotation",
    base: "/admin2/rotation",
    states: [
      { slug: "", name: "노출 이력과 앵커", who: "최상위 관리자", note: "확정된 검사지에서 문항이 몇 번 나갔는지 · 한계(2회 연속)에 닿으면 「한 회차 쉬게 하세요」 · 앵커 비율(목표 30%) · 공개되거나 사용 중지된 앵커 경고 · 앵커 지정은 문항 상세에서" },
    ],
  },
  {
    id: "screen-guard",
    area: "design2",
    zone: "admin2",
    name: "응시 화면 보호",
    wbs: "ADM-05-3",
    real: "/admin2/security",
    base: "/admin2/security",
    states: [
      { slug: "", name: "보호 장치", who: "최상위 관리자", note: "글 복사 · 드래그 막기 / 마우스 오른쪽 버튼 막기 / 응시자 표시 겹치기 — 막는 것 · 못 막는 것 · 치르는 대가 · 켜기 / 끄기 · 「차단은 보조, 대비책은 회전」" },
      { slug: "ask", name: "켜고 끌 때 사유 창", who: "최상위 관리자", popup: true, note: "응시자 표시 겹치기 켬 · 사유 10자 이상 · 응시 화면에 곧바로 적용" },
      { slug: "after", name: "켠 뒤 · 변경 기록", who: "최상위 관리자" },
      { slug: "readonly", name: "출제자가 열었을 때", who: "전문가 · 출제자", note: "켜고 끄는 단추가 없다 — 문항 검수 권한이 한다" },
    ],
  },
  {
    id: "schedulers",
    zone: "admin2",
    name: "스케줄러 · 리포트와 개인정보 스케줄러를 한곳에",
    wbs: "v4/new/11 · Q3 6.14",
    real: "/admin2/schedulers",
    base: "/admin2/schedulers",
    states: [
      { slug: "", name: "스케줄러", who: "최상위 관리자", note: "리포트 — 채점 완료 7일 뒤 오전 9시 · 개인정보 — 자동 파기 켜짐" },
      { slug: "report/edit", name: "리포트 스케줄러 · 날을 당기는 중", who: "최상위 관리자", note: "7일 → 3일 · 저장하면 4건이 바로 발행된다는 안내" },
      { slug: "report/time", name: "리포트 스케줄러 · 발행 시각을 고치는 중", who: "최상위 관리자", note: "오전 9시 → 오후 2시" },
      { slug: "report/now", name: "리포트 스케줄러 · 채점이 끝나는 대로", who: "최상위 관리자", note: "시각 칸이 잠긴다 · 기다리던 6건이 모두 나간다는 안내" },
      { slug: "report/saved", name: "리포트 스케줄러 · 저장한 뒤", who: "최상위 관리자", note: "3일 · 마지막 변경이 적힌다" },
      { slug: "privacy/edit", name: "개인정보 스케줄러 · 보관기간을 고치는 중", who: "최상위 관리자", note: "탈퇴 30일 → 14일 · 파기 대기 3건 → 5건" },
      { slug: "privacy/saved", name: "개인정보 스케줄러 · 저장한 뒤", who: "최상위 관리자" },
      { slug: "privacy/off", name: "개인정보 스케줄러 · 자동 파기 꺼짐", who: "최상위 관리자", note: "보관기간이 지나도 파기 대기에 오르지 않는다" },
    ],
  },
  {
    id: "privacy-purge",
    zone: "admin2",
    name: "개인정보 파기 · 예전 이름 「파기 스케줄러」",
    wbs: "Q3 6.14",
    real: "/admin2/privacy/purge",
    base: "/admin2/privacy/purge",
    states: [
      { slug: "", name: "파기 대기", who: "최상위 관리자", note: "파기 실행 판은 접혀 있다" },
      { slug: "run", name: "파기 실행 판을 폄", who: "최상위 관리자", note: "자동 파기는 값만 표시하고 「스케줄러에서 변경」 · 사유를 적어야 실행" },
      { slug: "done", name: "파기 완료", who: "최상위 관리자", note: "방금 지운 줄이 넘어와 있다" },
      { slug: "off", name: "자동 파기가 꺼져 있을 때", who: "최상위 관리자", note: "철회 요청만 대기에 있다" },
    ],
  },
  {
    id: "my-counsel",
    zone: "my",
    name: "보호자 홈 · 면담 상태",
    wbs: "M.2.13",
    real: "/my",
    base: "/my",
    states: [
      { slug: "counsel", name: "면담 예약 확정", who: "보호자" },
      { slug: "counsel/today", name: "오늘 면담 · 입장 가능", who: "보호자" },
      { slug: "counsel/pay-wait", name: "면담 결제 대기", who: "보호자" },
      { slug: "counsel/assigning", name: "상담 전문가 배정 중", who: "보호자" },
      { slug: "counsel/done", name: "면담 완료", who: "보호자" },
      { slug: "counsel/none", name: "신청한 면담 없음", who: "보호자", note: "결과가 발행된 학생에게 「면담 신청」" },
    ],
  },
  {
    id: "notification-settings",
    zone: "my",
    name: "알림 설정 · 면담 안내와 앱 알림",
    wbs: "L.1.13 · M.2.12",
    real: "/my/account/notification",
    base: "/my/account/notification",
    states: [
      { slug: "", name: "알림 설정", who: "보호자", note: "받을 소식 9가지(답 사진 다시 올리기는 필수) · 앱 알림 추가" },
      { slug: "push-off", name: "이 기기의 앱 알림이 꺼져 있음", who: "보호자" },
      { slug: "saved", name: "저장 완료", who: "보호자" },
    ],
  },
  {
    id: "exam-result-counsel",
    zone: "my",
    name: "결과 화면 · 「면담 신청」 버튼",
    wbs: "M.2.11",
    real: "/exam/result",
    base: "/exam/result",
    states: [
      { slug: "", name: "결과 발행됨 · 면담 신청 가능", who: "보호자" },
      { slug: "booked", name: "이미 면담을 신청함", who: "보호자" },
      { slug: "pending", name: "결과 발행 전", who: "보호자", note: "버튼이 없다" },
    ],
  },
  {
    id: "student-results-counsel",
    zone: "student",
    name: "진단 결과 · 「면담 신청」 버튼",
    wbs: "M.2.11",
    real: "/student/results · /student/results/[회차]/[학년]",
    base: "/student/results",
    states: [
      { slug: "", name: "목록 · 면담 신청 가능", who: "학생 (만 14세 이상)" },
      { slug: "detail", name: "결과지 · 면담 신청 가능", who: "학생 (만 14세 이상)" },
      { slug: "booked", name: "목록 · 이미 면담을 신청함", who: "학생 (만 14세 이상)" },
      { slug: "child", name: "목록 · 보호자가 신청", who: "학생 (만 14세 미만)", note: "버튼 대신 안내" },
    ],
  },
  {
    id: "exam-guide-mic",
    zone: "exam",
    name: "진단 안내 · 응시 전 마이크 점검",
    wbs: "Q.1.4",
    real: "/exam/info",
    base: "/exam/info",
    states: [
      { slug: "", name: "점검 전", who: "사용자 · 로그인 후" },
      { slug: "guest", name: "점검 전", who: "사용자 · 로그인 전" },
      { slug: "mic/asking", name: "마이크 사용 허용을 기다리는 중", who: "사용자 · 로그인 후" },
      { slug: "mic/listening", name: "말하는 중 · 소리 확인", who: "사용자 · 로그인 후" },
      { slug: "mic/ok", name: "점검 통과", who: "사용자 · 로그인 후", note: "받아 적은 글이 보인다" },
      { slug: "mic/denied", name: "마이크 사용이 막혀 있음", who: "사용자 · 로그인 후" },
      { slug: "mic/none", name: "마이크를 찾지 못함", who: "사용자 · 로그인 후" },
      { slug: "mic/quiet", name: "소리가 들리지 않음", who: "사용자 · 로그인 후" },
      { slug: "mic/unsupported", name: "음성 입력을 쓸 수 없는 브라우저", who: "사용자 · 로그인 후" },
    ],
  },
  {
    id: "report-answers",
    zone: "report",
    name: "진단 보고서 · 음성 입력 답과 사진 답안 표시",
    wbs: "Q.1.7",
    real: "/report/full (정밀본 과목 면)",
    base: "/report/answers",
    states: [
      { slug: "", name: "대표 문항의 답 · 음성 입력 표시와 사진 답안", note: "국어 면은 음성 입력, 과학 면은 사진" },
      { slug: "photo", name: "사진 답안 크게 보기 창", popup: true },
      { slug: "none", name: "글로 쓴 답만 있는 보고서", note: "표시가 붙지 않는다 — 지금과 같다" },
    ],
  },

  {
    id: "mail",
    zone: "mail",
    name: "이메일 알림",
    wbs: "Q3 1.1 · v4/ns/7.1.2",
    real: "(메일 본문)",
    base: "/mail",
    states: [
      { slug: "verify", name: "이메일 인증" },
      { slug: "welcome", name: "가입 완료" },
      { slug: "reset-password", name: "비밀번호 재설정" },
      { slug: "student-registered", name: "학생 등록 완료" },
      { slug: "exam-applied", name: "진단 접수 완료" },
      { slug: "payment-done", name: "결제 완료" },
      { slug: "exam-open", name: "응시 시작 안내" },
      { slug: "exam-remind", name: "응시 미완료 안내" },
      { slug: "report-published", name: "진단 결과 발행" },
      { slug: "photo-request", name: "답 사진 다시 올리기 요청", who: "보호자", note: "운영자가 요청을 보낼 때 · 「사진 다시 올리기」" },
      { slug: "photo-remind", name: "답 사진 올릴 기한 하루 전", who: "보호자", note: "그때까지 올라오지 않았을 때만" },
      { slug: "photo-received", name: "다시 올린 답 사진 받음", who: "보호자" },
      { slug: "counsel-confirmed", name: "면담 예약 확정" },
      { slug: "counsel-changed", name: "면담 일정 변경" },
      { slug: "counsel-remind", name: "면담 하루 전 안내" },
      { slug: "inquiry-answered", name: "1:1 문의 답변" },
      { slug: "leave-requested", name: "회원 탈퇴 접수" },
      { slug: "expert-applied", name: "전문가 가입 신청 접수" },
      { slug: "expert-approved", name: "전문가 가입 승인" },
      { slug: "expert-rejected", name: "전문가 가입 반려" },
    ],
  },
  {
    id: "alimtalk",
    zone: "message",
    name: "알림톡 · 문자",
    wbs: "v4/ns/7.1.2",
    real: "(알림톡 · 문자 본문)",
    base: "/message",
    states: [
      { slug: "photo-request", name: "알림톡 · 답 사진 다시 올리기 요청", who: "보호자", note: "단추 「사진 다시 올리기」 · 로그인 없이 열리는 링크" },
      { slug: "photo-request/sms", name: "문자 · 알림톡을 받을 수 없을 때", who: "보호자", note: "같은 내용을 장문 문자로 · 링크 주소를 글 안에" },
      { slug: "photo-remind", name: "알림톡 · 답 사진 올릴 기한 하루 전", who: "보호자", note: "그때까지 올라오지 않았을 때만" },
    ],
  },
  ...design4Screens(),
  /* ── 문항 출제 · 원안지 업로드 — 한글 · 워드로 채운 원안지를 올리면 칸대로 문항을 등록(2026-11-26 사용자 요청) ── */
  {
    id: "wonan-upload",
    area: "design5",
    zone: "admin2",
    name: "문항 출제 · 파일 업로드 · 지식 베이스",
    wbs: "EXP-02",
    real: "/admin2/authoring",
    base: "/admin2/authoring",
    states: [
      { slug: "", name: "올리기 전", note: "머리 단추 맨 앞 「지식 베이스」 · 「AI 문항 출제」 다음에 「파일 업로드」 — 한글(.hwpx) · 워드(.docx) 원안지, 여러 파일을 한 번에" },
      { slug: "reading", name: "파일 읽는 중", note: "단추가 「파일 읽는 중…」으로 바뀌고 막힌다" },
      { slug: "set", name: "올린 뒤 · 세트 문항 상세", note: "파일을 읽어 바로 문항 상세로 — 원안지가 세트라 세트 문항(공통 지시문 · 지문 + S1 · S2 · S3 · S4)으로, ② ~ ⑬ 칸이 다 채워져 있다. 남은 것은 자가 체크리스트 · 제출 확인" },
      { slug: "single", name: "올린 뒤 · 독립 문항 상세", note: "같은 길로 독립 원안지를 올리면 독립 문항 상세" },
      { slug: "done", name: "등록 완료", note: "초록 띠 · 「원안지에서 3개 문항을 작성 중으로 등록했습니다」 · 목록 맨 위에 새 문항. 한 개만 걸림 없이 들어오면 띠 없이 바로 문항 상세가 열린다" },
      { slug: "warn", name: "등록 · 손볼 곳 있음", note: "노란 띠 · 그림은 옮기지 않음 · 학년이나 정답을 찾지 못한 칸을 적는다" },
      { slug: "error", name: "읽지 못함", note: "빨간 띠 · 「등록한 문항이 없습니다」 · 원안지가 아닌 파일 · 옛 한글(.hwp)" },
    ],
  },
  /* ── 진단 회차 삭제 — 목록에서 골라 지우고, 상세에서도 지운다. 진행중은 못 지운다(2026-12-01 사용자 요청) ──
     회차 번호는 components/design/screens/roundDeleteSample.ts에 있는 것이다 */
  {
    id: "round-delete-list",
    area: "design8",
    zone: "admin2",
    name: "진단 회차 · 선택 삭제",
    wbs: "ADM-05",
    real: "/admin2/rounds",
    base: "/admin2/rounds",
    states: [
      { slug: "", name: "목록", note: "줄마다 체크 · 머리의 전체 선택 · 「선택 삭제」. 진행중 회차는 체크가 꺼져 있고 까닭을 적는다" },
      { slug: "selected", name: "선택한 모습", note: "2개 선택 · 「선택 삭제」가 켜진다" },
      { slug: "all", name: "전체 선택", note: "진행중 2개는 빠진다" },
      { slug: "confirm", name: "삭제 확인 창", popup: true, note: "지울 회차 · 함께 지워지는 것 · 되돌릴 수 없음" },
      { slug: "done", name: "삭제 뒤", note: "지운 회차가 빠지고 초록 띠로 알린다" },
      { slug: "running", name: "진행중 회차만 남은 목록", note: "지울 것이 없어 전체 선택도 꺼진다" },
    ],
  },
  {
    id: "round-delete-detail",
    area: "design8",
    zone: "admin2",
    name: "회차 상세 · 삭제",
    wbs: "ADM-05-4",
    real: "/admin2/rounds/[id]",
    base: "/admin2/rounds",
    states: [
      { slug: "2027-1", name: "대기중 회차 · 2027 1회차", note: "머리 단추 끝에 「삭제」" },
      { slug: "2027-1/confirm", name: "대기중 회차 · 삭제 확인 창", popup: true },
      { slug: "2026-4", name: "대기중 회차 · 2026 파일럿 4회차" },
      { slug: "2026-3", name: "진행중 회차 · 응시 중", note: "「삭제」가 꺼져 있고 까닭을 적는다" },
      { slug: "2026-2", name: "진행중 회차 · 채점 중", note: "「삭제」가 꺼져 있고 까닭을 적는다" },
      { slug: "2026-1", name: "마감 회차 · 2026 파일럿 1회차" },
      { slug: "2026-1/confirm", name: "마감 회차 · 삭제 확인 창", popup: true, note: "답안 · 채점 · 보고서 수를 빨간 글씨로 알린다" },
      { slug: "2026-1/done", name: "상세에서 삭제한 뒤", note: "목록으로 돌아와 초록 띠로 알린다" },
      { slug: "2025-4", name: "마감 회차 · 2025 파일럿 4회차" },
    ],
  },
  {
    id: "review-check",
    area: "design8",
    zone: "admin2",
    name: "문항 검수 · 체크해서 AI 검수 · 구성 · 일시 · 수정일시",
    wbs: "EXP-03",
    real: "/admin2/review",
    base: "/admin2/review",
    states: [
      { slug: "", name: "목록", note: "줄마다 체크 · 머리의 전체 선택. 체크하기 전에는 「AI 문항 검수」가 꺼져 있다. AI 검수를 할 수 없는 문항은 체크가 꺼져 있다. 「구성」 칸에 독립 · 세트. 맨 오른쪽에 「일시」 · 「수정일시」" },
      { slug: "selected", name: "선택한 모습", note: "2개 선택 · 「AI 문항 검수 2」가 켜진다" },
      { slug: "all", name: "전체 선택", note: "AI 검수를 할 수 있는 문항만 선택된다" },
      { slug: "done", name: "AI 검수 뒤", note: "체크한 문항만 검수자 대기로 넘어가고 결과 띠가 선다" },
      { slug: "empty", name: "AI 검수할 문항이 없을 때", note: "체크 칸이 없고 단추도 꺼져 있다" },
    ],
  },
  /* 문항 목록 셋(출제 · 검수 · 은행)의 맨 오른쪽 두 칸. 검수는 위 화면에 함께 들어 있다 */
  {
    id: "authoring-dates",
    area: "design8",
    zone: "admin2",
    name: "문항 출제 · 구성 · 일시 · 수정일시",
    wbs: "EXP-02",
    real: "/admin2/authoring",
    base: "/admin2/authoring",
    states: [{ slug: "", name: "목록", note: "「구성」 칸에 독립 · 세트. 맨 오른쪽에 「일시」 · 「수정일시」" }],
  },
  {
    id: "bank-dates",
    area: "design8",
    zone: "admin2",
    name: "문항 은행 · 구성 · 일시 · 수정일시",
    wbs: "ADM-04",
    real: "/admin2/items",
    base: "/admin2/items",
    states: [{ slug: "", name: "목록", note: "「구성」 칸에 독립 · 세트. 맨 오른쪽에 「일시」 · 「수정일시」" }],
  },
  {
    id: "standard-codes",
    area: "design8",
    zone: "admin2",
    name: "문항 출제 상세 · 성취기준 코드 여러 개",
    wbs: "ADM-04-1",
    real: "/admin2/items/[문항]",
    base: "/admin2/authoring/standards",
    states: [
      { slug: "", name: "코드 3개", note: "코드와 내용이 한 줄. 줄마다 「삭제」, 아래에 「+ 코드 추가」 · 「단원에서 고르기」. 코드 여러 개를 붙여 넣으면 줄이 나뉜다" },
      { slug: "one", name: "코드 1개", note: "단원을 고르면 지금처럼 첫 코드가 들어간다" },
      { slug: "empty", name: "빈 문항" },
      { slug: "added", name: "코드 추가를 누른 모습", note: "빈 줄이 하나 더 생긴다" },
      { slug: "picker", name: "단원에서 고르기", note: "단원의 성취기준을 체크하면 줄이 생기고, 풀면 빠진다" },
      { slug: "wrong", name: "잘못 적은 코드", note: "줄 아래에 까닭을 적는다 — 다른 학년 · 형식 · 같은 코드" },
      { slug: "set", name: "세트 문항 안의 문항", note: "세트는 문항마다 따로 적는다" },
      { slug: "locked", name: "검수 대기 · 잠긴 모습", note: "보기만 한다" },
    ],
  },
  /* ── 학생 상세 · 수정 · 삭제 — 보호자가 「학생」 탭에서 아이를 열어 고치고 지운다(2026-12-02 사용자 요청) ── */
  {
    id: "child-manage",
    area: "design8",
    zone: "my",
    name: "학생 상세 · 수정 · 삭제",
    wbs: "ACC-03-1",
    real: "/my/children/[id]",
    base: "/my/children/sample",
    states: [
      { slug: "", name: "학생 상세", who: "보호자", note: "이름 옆에 「정보 수정」 · 「학생 삭제」" },
      { slug: "edit", name: "정보 수정", who: "보호자", note: "등록 화면과 같은 칸 · 같은 검사. 값이 채워진 채로 열린다" },
      { slug: "edit/error", name: "정보 수정 · 입력 오류", who: "보호자" },
      { slug: "saved", name: "저장한 뒤", who: "보호자", note: "상세로 돌아와 초록 띠" },
      { slug: "delete", name: "삭제 확인 창", who: "보호자", popup: true, note: "함께 사라지는 것(등록 정보 · 접속코드 · 남은 응시권) · 되돌릴 수 없음" },
      { slug: "deleted", name: "삭제 뒤 · 학생 목록", who: "보호자", note: "지운 아이가 빠지고 초록 띠" },
      { slug: "record", name: "결과가 있는 학생 상세", who: "보호자" },
      { slug: "record/delete", name: "결과가 있는 학생 · 삭제 창", who: "보호자", popup: true, note: "여기서 지우지 않고 「자료 파기 요청」으로 보낸다" },
      { slug: "list", name: "삭제 전 · 학생 목록", who: "보호자" },
    ],
  },
  /* ── 보호자 홈에서 학생으로 바로 진단하기 — 접속코드를 다시 적지 않고 아이의 시험 화면을 연다(2026-12-02 사용자 요청) ── */
  {
    id: "child-direct",
    area: "design8",
    zone: "my",
    name: "보호자 홈 · 학생으로 바로 진단하기",
    wbs: "ACC-03",
    real: "/my",
    base: "/my",
    states: [
      { slug: "", name: "보호자 홈 · 「진단하기」 칸", who: "보호자", note: "학생 줄마다 「진단하기」. 결제한 진단이 있는 아이는 파란 단추" },
      { slug: "confirm", name: "학생으로 진단할까요? 확인 창", who: "보호자", popup: true, note: "아이가 직접 푼다 · 언제든 돌아온다 · 결과와 개인정보는 안 보인다" },
      { slug: "student", name: "보호자가 연 학생 화면", who: "학생", note: "위에 노란 띠와 「보호자 화면으로」. 과목마다 「진단 시작」" },
      { slug: "nopay", name: "접수한 진단이 없는 아이", who: "보호자", popup: true, note: "「진단을 먼저 접수해야 합니다」 → 진단 접수(무료)로 보낸다" },
    ],
  },
  /* ── 진단 접수 · 맛보기 단추 · 학교급 → 학년 칩 — 왼쪽 학년 칸을 걷고 위에 칩 두 줄(2026-12-02 사용자 요청) ── */
  {
    id: "student-apply-taste",
    area: "design8",
    zone: "student",
    name: "진단 접수 · 맛보기 · 학교급 → 학년 칩",
    wbs: "ASM-01",
    real: "/student/apply",
    base: "/student/apply",
    states: [
      { slug: "", name: "내 학년(초4)이 골라진 처음 모습", who: "학생", note: "머리 오른쪽 「맛보기 풀어보기」 · 검색 칸 위 학교급 · 학년 칩" },
      { slug: "free", name: "응시료 · 무료만", who: "학생" },
      { slug: "middle", name: "중학교 1학년을 고른 모습", who: "학생", note: "아직 열린 진단이 없어 빈 목록과 그 까닭" },
      { slug: "high", name: "고등학교 2학년을 고른 모습", who: "학생" },
      { slug: "pay", name: "유료 진단 접수하기 · 결제가 필요한 진단입니다", who: "보호자가 연 학생 화면", popup: true, note: "「결제하러 가기」 → 학생 선택을 건너뛴 결제" },
    ],
  },
  /* ── 결제 · 학생 선택 건너뛰기 — 학생 화면의 유료 진단 「접수하기」에서 들어온다(2026-12-02 사용자 요청) ── */
  {
    id: "pay-direct",
    area: "design8",
    zone: "my",
    name: "결제 · 학생 선택 건너뛰기",
    wbs: "PAY-03",
    real: "/my/payments/checkout?students=…",
    base: "/my/payments/checkout",
    states: [
      { slug: "", name: "상품 · 결제 — 학생과 진단이 정해진 채", who: "보호자", note: "단계 표시 ①에 학생 이름 · 「학생 바꾸기」 · 진단 미리 골라 둠" },
      { slug: "done", name: "결제 완료 · 접수 완료", who: "보호자", note: "「학생으로 진단하러 가기」" },
    ],
  },
  /* ── design9 — 회원 채점 다듬기(2026-12-03 사용자 요청) ── */
  {
    id: "grading-lowconf",
    area: "design9",
    zone: "admin2",
    name: "회원 채점 · 확신도 낮은 문항만 · 근거 보기 창",
    wbs: "Q.1.6",
    real: "/admin2/grading/members · /admin2/grading/members/[답안지]",
    base: "/admin2/grading/members",
    states: [
      { slug: "", name: "목록 · 확인할 답안지", who: "최상위 관리자", note: "답안지 136장 · 학생 · 코드 칸 · 줄을 누르면 바로 채점하기 창 · 줄을 골라 「채점자 배정」 · 채점 전 · 채점 중 · 채점 완료 · 전체 탭 · 검색 · 진단명 · 학년 · 과목 · 확신도 · 생성일 거르개 · 25 · 50 · 100줄 · 생성일시 · 마지막 채점 · 채점자 · 왼쪽 메뉴에서 「진단 채점」이 빠졌다" },
      { slug: "assign", name: "채점자 배정 창", who: "최상위 관리자", popup: true, note: "채점 전 · 미배정 답안지 12장을 골라 둔 모습 · 채점자마다 지금 맡은 답안지 수" },
      { slug: "assign/done", name: "목록 · 채점자를 배정한 뒤", who: "최상위 관리자", note: "12장에 김도윤" },
      { slug: "empty", name: "목록 · 채점 전 답안지 없음", who: "최상위 관리자" },
      { slug: "2026-3-0412/grade", name: "채점하기 창 · 첫 문항", who: "최상위 관리자", popup: true, note: "목록 위에 바로 열린다 · 크기가 정해진 창 · 학생 · 코드 · 답안지 몇째 · AI 점수 · 확신도 · 「근거 보기」 · 점수 단추" },
      { slug: "2026-3-0412/grade/why", name: "근거 보기 창", who: "최상위 관리자", popup: true, note: "예전 진단 채점 화면 — AI 판정 · 근거 · 루브릭 · 「채점하고 다음 문항」을 누르면 채점하기 창이 다음 문항으로" },
      { slug: "2026-3-0412/grade/2", name: "채점하기 창 · 둘째 문항", who: "최상위 관리자", popup: true },
      { slug: "2026-3-0412/grade/3", name: "채점하기 창 · 0412 마지막 문항", who: "최상위 관리자", popup: true, note: "「다음 답안지 →」 — 목록으로 나가지 않고 다음 답안지로" },
      { slug: "2026-3-0418/grade", name: "채점하기 창 · 이어서 연 다음 답안지(0418)", who: "최상위 관리자", popup: true, note: "답안지 2 / N · 문항 1 / 2" },
      { slug: "2026-3-0418/grade/2", name: "채점하기 창 · 0418 · 서술형 최대 길이 답", who: "최상위 관리자", popup: true, note: "200자에 가까운 답 · 창 크기가 그대로" },
    ],
  },
  {
    id: "report-editions",
    area: "design9",
    zone: "admin2",
    name: "리포트 승인 · 요약본과 정밀본을 따로 발행",
    wbs: "EXP-08 · v4/new/11",
    real: "/admin2/reports/approval · /admin2/reports/approval/[리포트]",
    base: "/admin2/reports/approval",
    states: [
      { slug: "", name: "목록 · 발행 예정", who: "최상위 관리자", note: "리포트 148건 · 발행 예정 · 회원 채점 대기 · 발행 완료 · 전체 탭 · 거르개 · 생성일시 · 채점 완료 · 줄을 골라 「선택한 요약본 지금 발행」 · 「선택한 정밀본 지금 발행」 · 요약본 — 채점이 끝나는 대로 · 정밀본 — 7일 뒤 오전 9시" },
      { slug: "schedule", name: "발행 일정 바꾸기 창", who: "최상위 관리자", popup: true, note: "요약본 · 정밀본을 따로 — 채점이 끝나는 대로 · 1일 · 3일 · 7일 뒤 · 발행 시각" },
      { slug: "schedule/saved", name: "목록 · 요약본 1일 · 정밀본 3일로 바꾼 뒤", who: "최상위 관리자", note: "정밀본 예정일이 당겨지고, 새 일정으로 지난 것은 바로 발행" },
      { slug: "done", name: "목록 · 발행 완료", who: "최상위 관리자" },
      { slug: "RP-2026-3-0474", name: "상세 · 회원 채점 없음 · 요약본 발행됨 · 정밀본 예정", who: "최상위 관리자", note: "「정밀본 지금 발행」" },
      { slug: "RP-2026-3-0474/publish", name: "정밀본 지금 발행 확인 창", who: "최상위 관리자", popup: true },
      { slug: "RP-2026-3-0474/published", name: "상세 · 정밀본을 직접 발행한 뒤", who: "최상위 관리자" },
      { slug: "RP-2026-3-0412", name: "상세 · 회원 채점 중 · 두 판 모두 대기", who: "최상위 관리자", note: "회원 채점을 마치면 일정이 시작된다" },
      { slug: "RP-2026-3-0493", name: "상세 · 요약본 1일 뒤 예정 · 정밀본 예정", who: "최상위 관리자", note: "일정을 요약본 1일 · 정밀본 3일로 바꾼 뒤 · 「요약본 지금 발행」" },
      { slug: "RP-2026-3-0493/publish", name: "요약본 지금 발행 확인 창", who: "최상위 관리자", popup: true },
      { slug: "RP-2026-3-0493/published", name: "상세 · 요약본을 직접 발행한 뒤", who: "최상위 관리자", note: "정밀본은 예정대로" },
    ],
  },
  /* ── 해석 템플릿 · 항목 추가 · 수정 · 삭제 · 칸 100개 넘게(2026-12-04 요청) ── */
  {
    id: "template-types",
    area: "design9",
    zone: "admin2",
    name: "해석 템플릿 · 항목 관리(추가 · 수정 · 삭제) · 칸 120개",
    wbs: "v4/new/11 · 사이트맵 ADM-08-1",
    real: "/admin2/reports/templates",
    base: "/admin2/reports/templates",
    states: [
      { slug: "", name: "목록 · 전체", who: "최상위 관리자", note: "칸 120개 · 전체 · 빈 칸 · 수정됨 · 기본 문구 탭 · 거르개(학년 · 항목 · 재능 축 · 발현 밴드 · 수정일) · 마지막 수정(언제 · 누가) · 「항목 관리」 · 「항목 추가」" },
      { slug: "reset", name: "기본 문구로 되돌리기 확인 창", who: "최상위 관리자", popup: true, note: "고친 칸 넷을 골라 둔 모습" },
      { slug: "reset/done", name: "목록 · 되돌린 뒤", who: "최상위 관리자" },
      { slug: "types", name: "항목 관리", who: "최상위 관리자", note: "항목마다 리포트 제목 · 작성 안내 · 나눠 쓰기 · 채운 칸 · 조립 규칙 · 마지막 수정 · 「수정」 · 「삭제」" },
      { slug: "types/add", name: "항목 추가 창", who: "최상위 관리자", popup: true },
      { slug: "types/c-teacher/edit", name: "항목 수정 창 · 추가한 항목", who: "최상위 관리자", popup: true, note: "이름 · 리포트 제목 · 작성 안내 — 나눠 쓰기는 바꿀 수 없다" },
      { slug: "types/edited", name: "항목 관리 · 수정한 뒤", who: "최상위 관리자" },
      { slug: "types/c-teacher/delete", name: "항목 삭제 확인 창 · 추가한 항목", who: "최상위 관리자", popup: true, note: "칸 · 조립 규칙이 함께 지워진다 · 확인란에 표시해야 삭제가 켜진다" },
      { slug: "types/type/delete", name: "항목 삭제 확인 창 · 기본 항목", who: "최상위 관리자", popup: true, note: "기본 항목이라는 경고가 한 줄 더" },
      { slug: "types/deleted", name: "항목 관리 · 삭제한 뒤", who: "최상위 관리자" },
    ],
  },
  /* ── CBT 문항지 표지 다듬기(2026-12-04 요청 · 디자인 검사 뒤 올림) ── */
  {
    id: "cbt-cover-area",
    area: "design9",
    zone: "exam",
    name: "CBT · 문항지 표지(과목 영역 · 성명 · 수험번호)",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/paid/[과목] · free (응시 전 점검 다음)",
    base: "/exam/session/cover",
    states: [
      { slug: "", name: "유료 진단 · 수학 영역", who: "학생 · 유료", note: "교시 대신 「수학 영역」 · 진단평가 이름 · 모두의재능 · 성명 · 수험번호(접속코드 한 칸에 한 글자) · 확인란에 표시해야 「진단 시작」이 켜진다 · 바깥 상자는 화면에 맞춰 늘고 두 줄 테두리 · 스크롤 없음" },
      { slug: "korean", name: "유료 진단 · 국어 영역", who: "학생 · 유료" },
      { slug: "science", name: "유료 진단 · 과학 영역", who: "학생 · 유료" },
      { slug: "free", name: "무료 진단 · 국어 · 수학 · 과학 영역", who: "학생 · 무료" },
    ],
  },
  /* ── 보호자 홈 · 상단 바 「학생 접속코드로 진단하기」(2026-12-04 요청) ── */
  {
    id: "parent-code-start",
    area: "design9",
    zone: "my",
    name: "보호자 홈 · 학생 접속코드로 진단하기",
    wbs: "ACC-03",
    real: "/my",
    base: "/my",
    states: [
      { slug: "", name: "보호자 홈 · 상단 바 단추", who: "보호자", note: "오른쪽 위 「등록 학생」 왼쪽에 「학생 접속코드로 진단하기」(홈페이지 머리와 같은 단추)" },
      { slug: "code", name: "접속코드 입력 창", who: "보호자", popup: true, note: "코드 8자리 · 생년월일 8자리 — 다 적기 전에는 「진단 시작」이 꺼져 있다" },
      { slug: "code/filled", name: "접속코드 입력 창 · 다 적은 모습", who: "보호자", popup: true, note: "「진단 시작」 → 보호자가 연 학생 화면(design8)" },
      { slug: "code/error", name: "접속코드 입력 창 · 맞지 않는 코드", who: "보호자", popup: true },
    ],
  },
  /* ── CBT 제출한 뒤 해석 — 세 물음만(2026-12-04 요청) ── */
  {
    id: "cbt-reflect-three",
    area: "design9",
    zone: "exam",
    name: "CBT · 제출한 뒤 해석 · 세 물음",
    wbs: "Q3 5.2.1 ~ 5.2.3",
    real: "/exam/session/paid/[과목] · free (제출한 뒤)",
    base: "/exam/session/paid/reflect",
    states: [
      { slug: "", name: "객관식 · 아직 고르지 않음", who: "학생 · 유료", note: "다른 보기도 생각해 봤나요? · 얼마나 자신 있었나요? · 지금 다시 풀 수 있다면? — 이 셋만 나온다" },
      { slug: "answered", name: "객관식 · 세 물음에 답함(같은 답)", who: "학생 · 유료", note: "이동판에서 검정 · 「작성함」" },
      { slug: "change", name: "객관식 · 「다른 답으로 바꿀래요」 · 새 답 칸", who: "학생 · 유료", note: "처음 고른 보기는 흐리게 잠긴다" },
      { slug: "change/picked", name: "객관식 · 새 답을 고른 뒤", who: "학생 · 유료" },
      { slug: "essay", name: "서술형 · 새 답 칸(글)", who: "학생 · 유료", note: "첫 물음(다른 보기)은 객관식에만" },
      { slug: "blank", name: "답하지 않은 문항", who: "학생 · 유료", note: "「이 답」이 없어 새 답 칸만" },
      { slug: "done", name: "해석까지 낸 뒤", who: "학생 · 유료" },
    ],
  },
  /* ── design10 — 문항마다 「음성 입력」 켜고 끄기(2026-12-04 요청) ── */
  {
    id: "item-voice",
    area: "design10",
    zone: "admin2",
    name: "문항 출제 상세 · 문항마다 음성 입력",
    wbs: "ITM-02",
    real: "/admin2/items/[문항]",
    base: "/admin2/items/voice",
    states: [
      { slug: "", name: "단일 문항 · 음성 입력 끔", who: "출제자", note: "분류 맨 아래 「음성 입력」 줄 · 체크 하나" },
      { slug: "on", name: "단일 문항 · 음성 입력 켬", who: "출제자", note: "체크하면 CBT의 글 칸에 「음성 입력」 단추가 선다" },
      { slug: "set", name: "세트 · 문항 목록의 「음성 입력」 칸", who: "출제자", note: "문항마다 체크 — 3번 · 4번 켬 · 객관식(1번 · 2번)은 「—」" },
      { slug: "set/q3", name: "세트 · 3번 문항 상세(단답형)", who: "출제자", note: "들어간 문항에도 같은 「음성 입력」 줄 · 켬" },
    ],
  },
  {
    id: "cbt-voice",
    area: "design10",
    zone: "exam",
    name: "CBT · 문항마다 음성 입력",
    wbs: "EXM-03",
    real: "/exam/session/paid",
    base: "/exam/session/paid/voice",
    states: [
      { slug: "", name: "음성 입력을 켠 문항", who: "학생", note: "빈칸 옆 · 쓰는 칸 아래 단추가 같은 크기 · 누르면 「■ 멈추기」 · 「다음」을 누르면 저절로 마침" },
      { slug: "off", name: "음성 입력을 끈 문항", who: "학생", note: "「음성 입력」 단추가 서지 않는다" },
    ],
  },
  {
    id: "bank-delete",
    area: "design10",
    zone: "admin2",
    name: "문항 은행 · 문항 선택 삭제",
    wbs: "ADM-04",
    real: "/admin2/items",
    base: "/admin2/items/delete",
    states: [
      { slug: "", name: "목록", note: "표 위 「선택 삭제」 — 체크하기 전에는 꺼져 있다" },
      { slug: "selected", name: "3개 선택", note: "지울 수 있는 둘 · 진행중 회차에 담긴 하나" },
      { slug: "confirm", name: "삭제 확인 창", note: "지울 문항 · 삭제할 수 없는 문항(진행중 회차 검사지) · 함께 지워지는 것 · 되돌릴 수 없음" },
      { slug: "done", name: "삭제 뒤", note: "표에서 빠지고 초록 띠로 알린다" },
    ],
  },
  {
    id: "cbt-guard",
    area: "design10",
    zone: "exam",
    name: "CBT · 부정행위 감지 팝업(2/20)",
    wbs: "ADM-05-3",
    real: "/exam/session/paid",
    base: "/exam/session/paid/guard",
    states: [
      { slug: "", name: "감지 · 2/20", who: "학생", note: "감지한 행동 · 더해진 점수 · 누적 막대 · 「확인하고 계속 풀기」" },
      { slug: "high", name: "기준 가까이 · 16/20", who: "학생", note: "막대가 주황 · 「4점 더 쌓이면 응시가 정지됩니다」" },
      { slug: "stopped", name: "정지 · 20/20", who: "학생", note: "「더 이상 응시할 수 없습니다」 · 운영자에게 전달 · 「내 진단으로」" },
    ],
  },
  {
    id: "grading-high",
    area: "design10",
    zone: "admin2",
    name: "회원 채점 · 확신도 0.75 이상 문항도 고치기",
    wbs: "Q.1.6",
    real: "/admin2/grading/members",
    base: "/admin2/grading/members/high",
    states: [
      { slug: "", name: "채점하기 창 · 기본(0.75 미만만)", who: "최상위 관리자", popup: true, note: "디자인 9와 같다 · 문항 줄 오른쪽에 「확신도 0.75 이상 문항도 보기」 체크(꺼짐)" },
      { slug: "on", name: "체크를 켠 뒤 · AI 확정 문항", who: "최상위 관리자", popup: true, note: "「AI 확정」 칸 뒤로 점선 단추 · AI 점수가 골라져 있음 · 「고칠 때만 점수를 누르세요」" },
      { slug: "on/fix", name: "AI 확정 문항 점수를 고친 모습", who: "최상위 관리자", popup: true, note: "「AI 2점 → 1점으로 고칩니다」 · 고친 문항 단추에 ✎" },
    ],
  },
  /* ── design15 — 보호자 홈 「학생으로 진단할까요?」 창 다듬기(2026-12-09 요청) ── */
  {
    id: "child-direct-dialog",
    area: "design15",
    zone: "my",
    name: "보호자 홈 · 학생으로 진단할까요? 창",
    wbs: "ACC-03",
    real: "/my",
    base: "/my",
    states: [
      { slug: "", name: "보호자 홈 · 「진단하기」", who: "보호자" },
      { slug: "before", name: "지금 창(고치기 전)", who: "보호자", popup: true, note: "본문이 가운데 정렬이라 점(•)이 왼쪽에 따로 떨어지고 줄마다 시작이 다름" },
      { slug: "confirm", name: "고친 창", who: "보호자", popup: true, note: "제목 · 한 줄 안내는 가운데 · 지킬 것 세 줄은 회색 상자 안 왼쪽 정렬 + 체크 · 짧은 말 · 취소 / 학생 화면 열기 같은 너비" },
    ],
  },
  /* ── design15 — 최종 제출 뒤 안내: 결과는 언제 · 어디서 보나 · 지금 할 일(2026-12-09 요청) ── */
  {
    id: "final-after",
    area: "design15",
    zone: "student",
    name: "최종 제출 뒤 · 결과는 언제 · 어디서 · 지금 할 일",
    wbs: "v4/new/32",
    real: "/student/exams/[회차]/[학년]",
    base: "/student/exams/2026-4/e4/done",
    states: [
      { slug: "", name: "최종 제출 바로 뒤의 창", who: "학생 · 유료", popup: true, note: "① 결과는 언제(제출 → 채점 → 전문가 확인 → 발행 · 발행 예정일) ② 어디서 보나(학생 · 보호자 · 문자 알림) ③ 지금 할 일(학부모 설문 · 정답과 해설)" },
      { slug: "page", name: "창을 닫은 뒤 · 진단 화면 「결과까지」", who: "학생 · 유료", note: "지금 단계 · 발행 예정일 · 어디서 보나 · 지금 할 일 · 늦어지면 다시 알림" },
      { slug: "ready", name: "결과가 나온 뒤", who: "학생 · 유료", note: "같은 칸이 「결과가 나왔습니다」와 「결과 보기」로 바뀜" },
    ],
  },
  /* ── design15 — 결과 리포트 「전문가 확인 중」에 언제 · 어떻게를 더하기(2026-12-09 요청) ── */
  {
    id: "result-wait",
    area: "design15",
    zone: "my",
    name: "결과 리포트 · 전문가 확인 중 → 나오는 날 · 보는 법",
    wbs: "RPT-01",
    real: "/exam/result · /my",
    base: "/exam/result",
    states: [
      { slug: "", name: "결과 리포트 · 확인 중인 진단", who: "보호자", note: "표 위 「결과는 이렇게 받아요」(언제 · 알림 · 보는 곳) · 결과 칸에 「전문가 확인 중」 + 「12월 16일(수) 이내」 + 자세히" },
      { slug: "detail", name: "「자세히」 창", who: "보호자", popup: true, note: "최종 제출 → 채점 → 전문가 확인(지금) → 결과 발행 · 문자 · 알림 · 늦어지면 다시 알림" },
      { slug: "home", name: "보호자 홈", who: "보호자", note: "상태 「최종제출」 아래 「결과 12.16 이내」 · 바로가기 「결과 리포트」 카드에 진행과 나오는 날" },
    ],
  },
  /* ── design15 — 보호자 홈 · 학생 탭 학생 목록 칸 맞추기 · 학생 탭에도 「진단하기」(2026-12-09 요청) ── */
  {
    id: "student-columns",
    area: "design15",
    zone: "my",
    name: "보호자 홈 · 학생 탭 — 학생 목록 칸 맞추기 · 「진단하기」",
    wbs: "ACC-03",
    real: "/my/children · /my",
    base: "/my/children",
    states: [
      { slug: "", name: "학생 탭 — 관리하는 곳", who: "보호자", note: "같이 쓰는 칸(이름 · 학교 · 학년 · 접속코드 · 설문 · 상태 · 진단 · 관리) + 이 탭만: 고르기 · 생년월일 · 코드 복사 · 응시권 · 분야(완료 수 2/3) · 보호자 연락처는 모두 같은 번호라 뺌 · 「진단하기」 새로" },
      { slug: "home", name: "보호자 홈 — 진행을 보는 곳", who: "보호자", note: "같이 쓰는 칸은 같은 이름 · 같은 순서 + 홈만: 분야 셋(언어·기호 · 수리·논리 · 자연·생태) · 「학생 관리 →」" },
    ],
  },
  /* ── design15 — 풀던 과목이 있으면 「진단 시작」 대신 「이어서 풀기」부터(2026-12-09 요청) ── */
  {
    id: "resume-first",
    area: "design15",
    zone: "student",
    name: "내 진단 — 풀던 과목부터 이어서 풀기 안내 창",
    wbs: "EXM-02",
    real: "/student/exams/[회차]/[학년]",
    base: "/student/exams/2026-4/e4",
    states: [
      { slug: "", name: "응시 현황 — 풀던 과목 하나 · 미시작 둘", who: "학생", note: "미시작 카드에 「언어·기호를 마친 뒤 시작할 수 있어요」 한 줄 · 「진단 시작」을 누르면 창" },
      { slug: "popup", name: "「진단 시작」을 누르면 — 이어서 풀기 안내", who: "학생", popup: true, note: "지금은 새 과목이 그냥 열림 → 「풀던 과목부터 이어서 풀어 주세요」 · 푼 문항 3/10 · 큰 단추 「언어·기호 이어서 풀기」 · 「닫기」" },
    ],
  },
  /* ── design11 — 새 공지 · 썸네일 · 링크 새 탭 / 현재 탭(2026-12-07 요청) ── */
  {
    id: "notice-thumb",
    area: "design11",
    zone: "admin2",
    name: "새 공지 · 썸네일 · 링크 열기 방식",
    wbs: "ADM-15",
    real: "/admin2/notices/new",
    base: "/admin2/notices/new",
    states: [
      { slug: "", name: "빈 폼", who: "최상위 관리자", note: "「썸네일」(이미지 올리기) · 「링크」(주소 · 현재 탭 / 새 탭) 칸이 더해짐" },
      { slug: "filled", name: "채운 폼 · 바깥 주소 · 새 탭", who: "최상위 관리자", note: "썸네일 미리보기 · 바꾸기 · 지우기 · https:// 주소는 새 탭으로 바뀜" },
      { slug: "inner", name: "사이트 안 주소 · 현재 탭", who: "최상위 관리자", note: "/로 시작하는 주소 · 현재 탭에서 열기" },
      { slug: "preview", name: "미리보기 · 사용자 팝업", who: "최상위 관리자", popup: true, note: "썸네일이 팝업을 채우고 · 누르면 링크를 새 탭에서 엶" },
    ],
  },
  {
    id: "inquiry-kakao",
    area: "design11",
    zone: "site",
    name: "1:1 문의 · 카카오톡 채널 제닉스",
    wbs: "PUB-06-2",
    real: "/support/inquiry",
    base: "/support/inquiry/kakao",
    states: [
      { slug: "", name: "1:1 문의 · 카카오톡 문의 · 푸터 QR", who: "누구나", note: "오른쪽 칸 이메일 아래 노란 「카카오톡으로 문의하기」 · QR · 푸터 오른쪽에 같은 QR" },
    ],
  },
  {
    id: "cbt-math-symbol",
    area: "design11",
    zone: "exam",
    name: "CBT · 수학 기호 열기 / 닫기",
    wbs: "EXM-03",
    real: "/exam/session/paid",
    base: "/exam/session/paid/math-symbol",
    states: [
      { slug: "", name: "닫힘", who: "학생", note: "문제 칸 오른쪽 아래 「√x 수학 기호 열기」" },
      { slug: "open", name: "열림 · 기호 판", who: "학생", note: "연산 · 비교 · 분수와 거듭제곱 · 도형과 단위 — 누르면 마지막 답 칸의 커서 자리에 들어감" },
      { slug: "typed", name: "기호로 식과 풀이를 쓴 모습", who: "학생", note: "□×3−4=20 · □=24÷3=8" },
    ],
  },
  {
    id: "final-survey-email",
    area: "design11",
    zone: "student",
    name: "최종 제출 · 학부모 설문 이메일로 보내기",
    wbs: "v4/new/32",
    real: "/student/exams/[회차]/[학년]",
    base: "/student/exams/2026-4/e4/final/email",
    states: [
      { slug: "", name: "빈 칸", who: "학생 · 유료", popup: true, note: "이메일 칸이 휴대폰 위 · 휴대폰 「인증」은 꺼짐(파일럿 뒤 사용)" },
      { slug: "filled", name: "이메일을 적은 뒤", who: "학생 · 유료", popup: true, note: "「이메일로 보내기」가 눌린다" },
      { slug: "sent", name: "보낸 뒤", who: "학생 · 유료", popup: true, note: "「링크 보냄」 · 다시 보내기" },
    ],
  },
  {
    id: "answers-report-link",
    area: "design11",
    zone: "student",
    name: "정답과 해설 · 맞춤 학습 위 「진단 결과」 단추",
    wbs: "없음",
    real: "/student/answers/[회차]/[학년]",
    base: "/student/answers/2026-3/e4/report",
    states: [
      { slug: "", name: "정오표 · 채점이 끝난 뒤", who: "학생 · 유료", note: "오른쪽 아래 「맞춤 학습」 위에 「진단 결과」가 함께 떠서 같이 움직인다" },
    ],
  },
  {
    id: "report-full-link",
    area: "design11",
    zone: "admin2",
    name: "리포트 승인 · 일정 바꾸기 · 「정밀본 보기」 이동 링크",
    wbs: "EXP-08",
    real: "/admin2/reports/approval",
    base: "/admin2/reports/approval/full-link",
    states: [
      { slug: "", name: "일정 바꾸기 창 · 결제 화면(기본)", who: "최상위 관리자", popup: true, note: "요약본 · 정밀본 일정 아래 「정밀본 보기」 이동 — 결제 화면(기본) · 링크 직접 넣기" },
      { slug: "link", name: "일정 바꾸기 창 · 설문 링크를 넣은 모습", who: "최상위 관리자", popup: true, note: "링크 칸 · 누르면 새 탭으로 · 결제로 돌리려면 「결제 화면 (기본)」" },
    ],
  },
  /* ── design16 — 리포트를 섹션으로 나누어 만들기(2026-12-12 요청) ── */
  {
    id: "report-builder",
    area: "design16",
    zone: "admin2",
    name: "조립 규칙 · 리포트 배치",
    wbs: "v4/new/11 · 사이트맵 ADM-08-4",
    real: "/admin2/reports/rules",
    base: "/admin2/reports/rules",
    states: [
      { slug: "", name: "정밀본 · 결과 요약 쪽", who: "최상위 관리자", note: "왼쪽 쪽 목록 · 가운데 A4 · 오른쪽 해석 템플릿 — 누르거나 끌어다 놓기 · 선을 끌어 크기 바꾸기 · 되돌리기" },
      { slug: "section", name: "섹션을 고른 모습", who: "최상위 관리자", note: "육각형 그래프 · 너비 · 높이 · 새 줄 · 넣는 때 · 글꼴 · 크기 · 항목 — 이 자리에만 걸린다" },
      { slug: "drag", name: "템플릿을 끌어다 놓는 중", who: "최상위 관리자", note: "놓일 자리가 파란 점선으로 뜨고 나머지가 밀린다" },
      { slug: "over", name: "한 쪽을 넘친 모습", who: "최상위 관리자", note: "빨간 선 · 「넘친 섹션을 새 쪽으로」" },
      { slug: "cover", name: "표지", who: "최상위 관리자", note: "남색 바탕 · 로고 · 제목 · 응시 정보도 섹션" },
      { slug: "brief", name: "요약본", who: "최상위 관리자", note: "3쪽 · 한눈에 보기 · 교과별 결과 · 집에서 할 일 · 정밀본과 따로 조합" },
      { slug: "bring", name: "정밀본에서 쪽 가져오기 창", who: "최상위 관리자", popup: true, note: "여러 쪽을 골라 요약본에 넣는다 · 반대로도 된다 · 섹션은 「고른 섹션」에서" },
      { slug: "preview", name: "전체 미리 보기 · 정밀본 17쪽", who: "최상위 관리자", note: "인쇄 · PDF" },
      { slug: "preview/brief", name: "전체 미리 보기 · 요약본 3쪽", who: "최상위 관리자" },
    ],
  },
  {
    id: "section-templates",
    area: "design16",
    zone: "admin2",
    name: "해석 템플릿 · 섹션",
    wbs: "v4/new/11 · 사이트맵 ADM-08-1",
    real: "/admin2/reports/templates · /admin2/reports/templates/[섹션]",
    base: "/admin2/reports/templates",
    states: [
      { slug: "", name: "섹션 목록", who: "최상위 관리자", note: "모양 · 이름 · 종류 · 부분 · 내용(AI 생성/학생 값/변하지 않음) · 제목 표시 · 쓰는 곳 · 줄을 누르면 고치기" },
      { slug: "add", name: "섹션 추가 창", who: "최상위 관리자", popup: true, note: "종류 21가지 · 글은 AI 생성 / 변하지 않는 글 · 그래프는 들어갈 값" },
      { slug: "b-text", name: "고치기 · 글", who: "최상위 관리자", note: "AI 생성 / 변하지 않는 글 · 써야 할 내용 · 예시 · 최대 길이 · 제목/본문 글꼴과 크기" },
      { slug: "b-hbar", name: "고치기 · 가로 막대 그래프", who: "최상위 관리자", note: "막대마다 이름 · 값 · 최대 · 기준선 · 단위 · 색 · 열 칸 눈금" },
      { slug: "b-vbar", name: "고치기 · 세로 막대 그래프", who: "최상위 관리자" },
      { slug: "b-radar", name: "고치기 · 육각형 그래프", who: "최상위 관리자", note: "꼭짓점마다 들어갈 값 · 숫자는 예시 · 꼭짓점 수만큼 모양이 바뀐다" },
      { slug: "b-table", name: "고치기 · 표", who: "최상위 관리자", note: "줄 · 칸 더하기 · 칸 너비 · 꼬리표" },
      { slug: "b-image", name: "고치기 · 이미지", who: "최상위 관리자", note: "파일 고르기 · 맞춤 · 사진 설명" },
      { slug: "v-dots", name: "고치기 · 점 비교 그래프", who: "최상위 관리자", note: "학생과 보호자 설문" },
      { slug: "a-chips", name: "고치기 · 문항 분포", who: "최상위 관리자" },
      { slug: "s-strong", name: "고치기 · 목록", who: "최상위 관리자" },
      { slug: "v-cards", name: "고치기 · 카드 묶음", who: "최상위 관리자" },
    ],
  },
  {
    id: "settings-alerts",
    area: "design16",
    zone: "admin2",
    name: "시스템 설정 · 알림",
    wbs: "ADM-13",
    real: "/admin2/settings",
    base: "/admin2/settings",
    states: [
      { slug: "alerts", name: "알림", who: "최상위 관리자", note: "카카오 · 메일 · SMS 활성 · 비활성 · 진단 생성 시 · 학생 진단 시작 · 진단 리포트 생성 시" },
      { slug: "alerts/saved", name: "알림 · 저장 뒤", who: "최상위 관리자" },
    ],
  },
  {
    id: "report-ai-prompt",
    area: "design16",
    zone: "admin2",
    name: "AI 리포트 프롬프트",
    wbs: "ADM-13-1 · EXP-08",
    real: "/admin2/ai/[업무]",
    base: "/admin2/ai/report",
    states: [
      { slug: "", name: "AI 칸 · 프롬프트와 첨부 파일", who: "최상위 관리자", note: "다른 AI 프롬프트 화면과 같은 모양 · AI마다 맨 아래에 파일 첨부 · 1번 글쓰기 · 2번 확인하기" },
      { slug: "try", name: "예시로 써 보기", who: "최상위 관리자", note: "AI가 읽은 것(써야 할 내용 · 예시 · 파일 · 학생 자료)과 쓴 글을 나란히" },
    ],
  },
  /* ── design20 — 결제와 상품 관리(2026-12-22 요청) ── */
  {
    id: "pay-products",
    area: "design20",
    zone: "my",
    name: "결제 · 응시권 · 패키지 · 맞춤학습 · 상담",
    wbs: "PAY-03",
    real: "/my/payments",
    base: "/my/payments",
    states: [
      { slug: "", name: "학생 선택 · 남은 이용권 · 결제 내역", who: "보호자", note: "학년이 달라도 함께 결제 · 이용권마다 사용 기한" },
      { slug: "checkout", name: "상품 고르기 · 전체", who: "보호자", note: "종류별로 묶은 상품 13개 · 결제 수단은 KG이니시스 하나" },
      { slug: "checkout/ticket", name: "상품 고르기 · 응시권", who: "보호자", note: "1회 50,000원 · 4회 100,000원 · 4회는 캠프 우선 선발 · 캠프 추가" },
      { slug: "checkout/package", name: "상품 고르기 · 패키지", who: "보호자", note: "다섯 가지 · 고르면 「캠프 추가」가 열리고 고른 캠프의 값을 더한다" },
      { slug: "checkout/study", name: "상품 고르기 · 맞춤학습", who: "보호자", note: "15회 10,000원" },
      { slug: "checkout/counsel", name: "상품 고르기 · 상담", who: "보호자", note: "온라인 100,000원 · 오프라인 200,000원" },
      { slug: "checkout/camp", name: "상품 고르기 · 캠프", who: "보호자", note: "캠프만 따로 결제 · 국내 · 해외 · 일정(몇 박 며칠) · 장소 · 캠프마다 다른 가격(예시)" },
      { slug: "done", name: "결제 완료 · 학생 여럿 또는 상담 · 맞춤학습", who: "보호자", note: "학생 한 명의 응시권 결제는 이 화면 없이 진단 접수로 바로 간다" },
    ],
  },
  {
    id: "student-ticket-apply",
    area: "design20",
    zone: "student",
    name: "진단 접수 · 결제하고 들어온 학생 화면",
    wbs: "ASM-01",
    real: "/student/apply",
    base: "/student/apply",
    states: [
      { slug: "paid", name: "결제한 뒤 바로", who: "보호자가 연 학생 화면", note: "「결제가 끝났습니다」 · 남은 응시권 · 접수할 진단 목록" },
      { slug: "seojun", name: "이서준 · 초등 4학년", who: "보호자가 연 학생 화면", note: "「진단 접수」를 눌러 들어옴" },
      { slug: "seoyeon", name: "이서연 · 초등 6학년 · 응시권 없음", who: "보호자가 연 학생 화면", note: "접수하기를 누르면 결제로 보낸다" },
    ],
  },
  {
    id: "product-catalog",
    area: "design20",
    zone: "admin2",
    name: "상품 관리 · 새 상품 구성",
    wbs: "PAY-01",
    real: "/admin2/products",
    base: "/admin2/products",
    states: [
      { slug: "", name: "목록", who: "최상위 관리자", note: "종류 다섯(응시권 · 패키지 · 맞춤학습 · 상담 · 캠프) · 구성 열" },
      { slug: "new", name: "상품 등록", who: "최상위 관리자", note: "구성(회수) · 상담 방식 · 캠프 혜택 · 이용 기간" },
      { slug: "PRD-0002", name: "수정 · 응시권 1회", who: "최상위 관리자" },
      { slug: "PRD-0003", name: "수정 · 응시권 4회", who: "최상위 관리자" },
      { slug: "PRD-0004", name: "수정 · 4회권 + 맞춤학습", who: "최상위 관리자", note: "105,000원" },
      { slug: "PRD-0005", name: "수정 · 4회권 + 온라인 상담", who: "최상위 관리자", note: "189,000원" },
      { slug: "PRD-0006", name: "수정 · 4회권 + 오프라인 상담", who: "최상위 관리자", note: "250,000원" },
      { slug: "PRD-0007", name: "수정 · 4회권 + 온라인 상담 + 맞춤학습", who: "최상위 관리자", note: "198,000원" },
      { slug: "PRD-0008", name: "수정 · 4회권 + 오프라인 상담 + 맞춤학습", who: "최상위 관리자", note: "259,000원" },
      { slug: "PRD-0009", name: "수정 · 맞춤학습 15회", who: "최상위 관리자", note: "10,000원" },
      { slug: "PRD-0010", name: "수정 · 온라인 상담", who: "최상위 관리자", note: "100,000원" },
      { slug: "PRD-0011", name: "수정 · 오프라인 상담", who: "최상위 관리자", note: "200,000원" },
      { slug: "PRD-0012", name: "수정 · 국내 캠프 · 가평", who: "최상위 관리자", note: "캠프마다 판매가를 따로 적는다 · 구분 · 일정 · 장소 · 정원 · 예시 390,000원" },
      { slug: "PRD-0013", name: "수정 · 국내 캠프 · 제주", who: "최상위 관리자", note: "예시 690,000원" },
      { slug: "PRD-0014", name: "수정 · 해외 캠프 · 싱가포르", who: "최상위 관리자", note: "예시 3,200,000원" },
    ],
  },
];

/** 상태의 주소 — /design/admin2/approvals/EX-2610-004/approve · /design2/admin2/items/IT-2702 */
export const designHref = (screen: DesignScreen, slug: string) =>
  `/${screen.area ?? "design"}${screen.base}${slug ? `/${slug}` : ""}`;

/** 그 구역의 화면들 */
export const screensIn = (area: DesignArea) => designScreens.filter((s) => (s.area ?? "design") === area);

export const designScreenOf = (id: string) => designScreens.find((s) => s.id === id)!;

/** 화면 파일 안에서 상태 주소를 짧게 쓰는 길 — const to = designLinks("approvals") */
export const designLinks = (id: string) => {
  const screen = designScreenOf(id);
  return (slug = "") => designHref(screen, slug);
};

export type DesignHit = { screen: DesignScreen; state: DesignState };

/** 주소(앞의 /design · /design2를 뗀 것)로 그 구역의 화면과 상태를 찾는다 */
export function findDesign(path: string, area: DesignArea = "design"): DesignHit | null {
  const full = `/${area}/${path}`;
  for (const screen of screensIn(area)) {
    const state = screen.states.find((s) => designHref(screen, s.slug) === full);
    if (state) return { screen, state };
  }
  return null;
}

/** 그 구역에서 열리는 주소 전부 — 앞의 /design/을 뗀 조각 배열 */
export const designPathsOf = (area: DesignArea) =>
  screensIn(area).flatMap((screen) =>
    screen.states.map((s) => designHref(screen, s.slug).slice(`/${area}/`.length).split("/")),
  );

export const designPaths = designPathsOf("design");

/**
 * /design3 화면의 단추가 가는 곳 — 같은 화면이 /design2에 있으면 그쪽으로, 없으면 /design 그대로
 * (2026-11-09 사용자 요청 「/design3의 버튼 연동은 /design2로」). /design2에 화면이 늘면 단추도 따라간다.
 *
 *   via2("/design/student/exams/2026-4/e4/doing") → "/design2/student/exams/2026-4/e4/doing"
 *   via2("/design/student/results/2026-3/e4")     → 그대로(/design2에 결과 화면이 없다)
 */
export function via2(href: string) {
  const rest = href.startsWith("/design/") ? href.slice("/design/".length) : null;
  return rest !== null && findDesign(rest, "design2") ? `/design2/${rest}` : href;
}

/**
 * /design4 — 공개 사이트 전체를 다시 짠 시안(2026-11-12). 메뉴 갈래 하나가 화면 하나이고,
 * 그 갈래의 하위 화면이 상태 한 줄씩이다. 사이트맵(lib/nav.ts)을 그대로 읽으므로 메뉴가 늘면 목록도 는다.
 * 번호가 들어가는 주소(참여진 상세 · 공지 · 게시글)는 예시 한 건으로 굳혔다.
 */
function design4Screens(): DesignScreen[] {
  const extra: Record<string, DesignState[]> = {
    "/about": [{ slug: "team/kim-jiwon", name: "참여진 상세", note: "예시 · 김지원 책임연구원" }],
    "/community": [
      { slug: "notice/NT-001", name: "공지사항 · 글 보기", note: "예시 · 첫 공지" },
      { slug: "board/BD-001", name: "자유게시판 · 글 보기", note: "예시 · 첫 글" },
      { slug: "board/write", name: "자유게시판 · 글쓰기", note: "로그인 전이면 로그인 안내" },
    ],
    "/legal": [{ slug: "", name: "정책 모음", note: "문서 열 가지를 세 묶음 목록으로 · 시행일" }],
  };
  const home: DesignScreen = {
    id: "d4-home",
    area: "design4",
    zone: "site",
    name: "홈",
    wbs: "PUB-01",
    real: "/",
    base: "/home",
    states: [
      { slug: "", name: "첫 화면", note: "큰 안내 판 · 로그인 상자 · 바로가기 셋 · 공지 | 자주 묻는 질문 · 더 알아보기" },
      { slug: "member", name: "첫 화면 · 로그인 뒤", who: "학부모", note: "로그인 상자 대신 자녀 진단 현황 · 내 페이지 · 머리띠에 이름 · 로그아웃" },
    ],
  };
  /* 로그인 · 회원가입 — 공개 사이트 시안과 같은 머리띠 · 푸터를 두른 계정 존 사본(2026-11-12 추가) */
  const account: DesignScreen[] = [
    {
      id: "d4-login",
      area: "design4",
      zone: "account",
      name: "로그인",
      wbs: "ACC-02",
      real: "/login/…",
      base: "/login",
      states: [
        { slug: "", name: "로그인", note: "간편 로그인 · 아이디 로그인 · 학생 접속코드로" },
        { slug: "student", name: "학생 접속코드 로그인", who: "학생", note: "8자리 접속코드 · 생년월일" },
        { slug: "recover", name: "아이디 · 비밀번호 찾기", note: "이메일 또는 휴대폰 번호로" },
      ],
    },
    {
      id: "d4-signup",
      area: "design4",
      zone: "account",
      name: "회원가입",
      wbs: "ACC-01",
      real: "/signup/…",
      base: "/signup",
      states: [
        { slug: "type", name: "회원 유형 선택", note: "개인(학생 · 학부모·법정대리인) · 전문가" },
        { slug: "join", name: "정보 입력", note: "휴대폰 본인확인 · 약관 동의" },
        { slug: "done", name: "가입 완료", note: "정보 입력을 거치지 않고 열면 빈 완료 화면" },
        { slug: "link", name: "기관 · 진단코드 연결", who: "학생", note: "만 14세 이상 학생 본인 가입 뒤" },
      ],
    },
    {
      id: "d4-consent",
      area: "design4",
      zone: "account",
      name: "법정대리인 동의",
      wbs: "ACC-03-1",
      real: "/consent/guardian?req=…",
      base: "/consent",
      states: [{ slug: "guardian", name: "법정대리인 동의", who: "보호자", note: "문자 · 알림톡 링크가 여는 화면 · req 없이 열면 안내" }],
    },
  ];
  return [
    home,
    ...account,
    ...[...siteMenu, d4LegalGroup].map((g) => ({
      id: `d4-${g.href.slice(1)}`,
      area: "design4" as const,
      zone: "site" as const,
      name: g.label,
      wbs: g.id,
      real: `${g.href}/…`,
      base: g.href,
      states: [
        ...(extra[g.href]?.filter((s) => s.slug === "") ?? []),
        ...g.children.map((c) => ({ slug: c.href.slice(g.href.length + 1), name: c.label, note: c.desc })),
        ...(extra[g.href]?.filter((s) => s.slug !== "") ?? []),
      ],
    })),
  ];
}
