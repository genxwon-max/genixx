import marks from "./marks.json";

/**
 * /design7 학부모 진입 안내 — 화면 열셋의 설명. 캡처와 번호 자리는 scripts/capture-design7.mjs가 뜬다
 * (public/design7 · marks.json). points의 순서가 캡처에 얹은 번호다.
 */
export type ShotId = keyof typeof marks;

export type Step = {
  shot: ShotId;
  title: string;
  /** 이 화면의 주소 */
  path: string;
  lead: string;
  points: { label: string; text: string }[];
  /** 갈림길 · 예외. 없으면 두지 않는다 */
  note?: string;
  /** 내려받을 파일 */
  file?: { href: string; label: string };
  /** 누르면 이어지는 곳 */
  next: string;
};

export type Phase = { id: string; name: string; steps: Step[] };

export const phases: Phase[] = [
  {
    id: "enter",
    name: "사이트에 들어오기",
    steps: [
      {
        shot: "01-notice",
        title: "안내 공지를 누릅니다",
        path: "/design4/home",
        lead: "사이트에 처음 들어오면 학부모 안내 공지가 뜹니다. 누르면 회원가입이 시작됩니다.",
        points: [{ label: "안내 공지", text: "그림 어디를 눌러도 회원가입으로 갑니다." }],
        note: "공지를 닫아도 됩니다. 커뮤니티의 공지사항에서 다시 볼 수 있고, 다음 화면처럼 첫 화면에서 가입할 수도 있습니다.",
        file: { href: "/design7/parent-guide-notice.png", label: "공지 이미지 파일 받기" },
        next: "회원 유형 고르기",
      },
      {
        shot: "02-home",
        title: "공지를 닫았다면 첫 화면에서 가입합니다",
        path: "/design4/home",
        lead: "공지를 닫으면 보이는 첫 화면입니다. 로그인 상자에서 가입을 시작합니다.",
        points: [
          { label: "회원가입", text: "로그인 상자의 두 번째 버튼입니다." },
          { label: "위쪽 회원가입 아이콘", text: "어느 화면에 있든 같은 자리에 있습니다." },
        ],
        note: "「학생 접속코드로 진단하기」는 아이가 쓰는 입구입니다. 학부모는 누르지 않습니다.",
        next: "회원 유형 고르기",
      },
    ],
  },
  {
    id: "join",
    name: "회원가입",
    steps: [
      {
        shot: "03-type",
        title: "개인 회원을 고릅니다",
        path: "/design4/signup/type",
        lead: "개인과 전문가 중에서 고릅니다. 학부모는 개인 회원입니다.",
        points: [{ label: "개인 회원으로 가입", text: "학생 본인과 학부모·법정대리인이 함께 쓰는 갈래입니다." }],
        next: "누가 가입하는지 고르기",
      },
      {
        shot: "04-role",
        title: "학부모·법정대리인을 고릅니다",
        path: "/design4/signup/type",
        lead: "가입하는 사람을 고릅니다. 만 14세 미만 자녀는 따로 가입하지 않고 이 계정으로 등록합니다.",
        points: [{ label: "학부모·법정대리인", text: "자녀를 등록하고, 동의하고, 결과를 보는 계정입니다." }],
        next: "가입 수단 고르기",
      },
      {
        shot: "05-method",
        title: "가입 수단을 고릅니다",
        path: "/design4/signup/type",
        lead: "간편 가입과 아이디 가입 중에서 고릅니다. 이 안내는 아이디 가입을 따라갑니다.",
        points: [
          { label: "간편 가입", text: "카카오·네이버·구글 계정을 씁니다. 아이디와 비밀번호를 만들지 않습니다." },
          { label: "아이디로 회원가입", text: "아이디와 비밀번호를 직접 만듭니다." },
        ],
        next: "정보 입력",
      },
      {
        shot: "06-account",
        title: "아이디·비밀번호·이름을 적습니다",
        path: "/design4/signup/join",
        lead: "한 화면에서 가입 정보를 모두 적습니다. 위에서부터 차례로 채웁니다.",
        points: [
          { label: "아이디", text: "영문 소문자로 시작하는 4~20자입니다. 「중복 확인」까지 눌러야 합니다." },
          { label: "비밀번호", text: "8자 이상, 대문자·소문자·숫자·기호 중 두 가지 이상을 씁니다." },
          { label: "이름", text: "보호자 본인의 이름을 적습니다." },
        ],
        note: "간편 가입이면 아이디·비밀번호 칸 대신 이메일이 채워진 채로 열립니다.",
        next: "같은 화면 아래의 본인인증",
      },
      {
        shot: "07-verify",
        title: "휴대폰 본인인증을 합니다",
        path: "/design4/signup/join",
        lead: "「휴대폰 인증하기」를 누르면 본인확인이 열립니다. 주민등록번호는 이 사이트를 지나가지 않습니다.",
        points: [
          { label: "본인확인", text: "인증이 끝나면 휴대폰 번호와 생년월일만 돌아옵니다. 만 19세 이상이어야 학부모로 가입됩니다." },
        ],
        note: "「시연용」이라고 적힌 세 버튼은 디자인 확인용입니다. 실제 서비스에서는 NICE 본인확인 창이 뜹니다.",
        next: "같은 화면 아래의 약관동의",
      },
      {
        shot: "08-terms",
        title: "약관에 동의하고 가입합니다",
        path: "/design4/signup/join",
        lead: "본인인증이 끝난 뒤 약관에 동의하면 「가입하기」가 켜집니다.",
        points: [
          { label: "본인인증 완료", text: "초록 글씨가 보이면 인증된 것입니다." },
          { label: "약관동의", text: "이용약관과 학력진단 개인정보 동의는 필수이고, 나머지 셋은 선택입니다. 「보기」로 전문을 읽습니다." },
          { label: "가입하기", text: "빈 칸이 없을 때 눌립니다." },
        ],
        next: "가입 완료",
      },
      {
        shot: "09-done",
        title: "가입이 끝났습니다",
        path: "/design4/signup/done",
        lead: "방금 만든 계정을 확인합니다. 아직 로그인 전입니다.",
        points: [
          { label: "가입 정보", text: "회원 유형, 아이디, 본인확인 결과를 확인합니다." },
          { label: "로그인하기", text: "이어서 자녀를 등록하려면 누릅니다." },
        ],
        next: "로그인",
      },
    ],
  },
  {
    id: "login",
    name: "로그인",
    steps: [
      {
        shot: "10-login",
        title: "만든 계정으로 로그인합니다",
        path: "/design4/login",
        lead: "가입한 방법 그대로 로그인합니다.",
        points: [
          { label: "아이디와 비밀번호", text: "방금 만든 것을 적습니다." },
          { label: "로그인", text: "등록한 자녀가 없으면 학생 등록 화면이 바로 열립니다." },
        ],
        note: "등록한 자녀가 이미 있으면 내 페이지(/my)로 갑니다.",
        next: "학생 등록",
      },
    ],
  },
  {
    id: "student",
    name: "학생 등록과 접속코드",
    steps: [
      {
        shot: "11-child",
        title: "아이의 필수 정보를 적습니다",
        path: "/my/children/new",
        lead: "다섯 가지만 채우면 등록됩니다.",
        points: [
          { label: "이름", text: "아이 이름을 적습니다." },
          { label: "생년월일", text: "숫자 여덟 자리입니다. 접속코드와 함께 쓰이므로 정확히 적습니다." },
          { label: "학교급", text: "초등학교·중학교·고등학교 중에서 먼저 고릅니다." },
          { label: "학년", text: "학교급을 고르면 열립니다." },
          { label: "아이 휴대전화", text: "없으면 「없음」을 고릅니다. 안내는 보호자에게 갑니다." },
        ],
        next: "같은 화면 아래의 선택 정보",
      },
      {
        shot: "12-child-more",
        title: "선택 정보를 더하고 등록합니다",
        path: "/my/children/new",
        lead: "성별, 주소, 관심 분야, 관찰한 특성, 학교명, 학습 경험은 선택입니다. 비워 두고 등록해도 됩니다.",
        points: [
          { label: "등록하고 접속코드 받기", text: "누르면 접속코드가 만들어집니다." },
          { label: "나중에 하기", text: "등록하지 않고 학생 목록으로 갑니다." },
        ],
        next: "접속코드 발급",
      },
      {
        shot: "13-code",
        title: "학생 접속코드가 만들어졌습니다",
        path: "/my/children/new",
        lead: "아이마다 여덟 자리 코드가 하나씩 나옵니다. 아이가 진단에 들어갈 때 쓰는 코드입니다.",
        points: [
          { label: "접속코드", text: "캡처의 코드는 예시입니다." },
          { label: "코드 복사", text: "복사해서 아이에게 건넵니다." },
          { label: "학생 목록으로", text: "코드는 학생 목록과 내 페이지에서 다시 볼 수 있습니다." },
        ],
        note: "만 14세 이상 아이는 처음 접속할 때 본인 동의 화면이 먼저 나옵니다.",
        next: "아이가 「학생 접속코드로 진단하기」에서 코드와 생년월일을 넣고 시작",
      },
    ],
  },
];

export const shotOf = (id: ShotId) => marks[id];
/** 차례대로 편 화면 열셋 */
export const steps = phases.flatMap((p) => p.steps);

/** 주소 꼬리 — 번호를 뗀 이름("01-notice" → "notice"). 화면이 끼어 번호가 밀려도 주소는 그대로다 */
export const slugOf = (id: ShotId) => id.slice(3);
export const hrefOf = (id: ShotId) => `/design7/parent/${slugOf(id)}`;
