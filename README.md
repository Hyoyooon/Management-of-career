# WorkLog — 매일 업무 일지 및 프로젝트 트래킹 웹 애플리케이션

회사에서 매일 진행하는 업무 일지와 단순 일정을 체계적으로 관리하고, 월간·주간·일간 단위로 업무의 연속성을 시각적으로 파악할 수 있는 React + Tailwind CSS + Firebase 기반 웹 애플리케이션입니다. (`DESIGN-coinbase.md` 디자인 가이드 준수)

---

## 1. 빠른 시작 (실행 방법)

> **필수 환경:** [Node.js](https://nodejs.org/) (v18 이상 권장)

```bash
# 1) 의존성 설치
npm install

# 2) 환경 변수 파일 생성 후 Firebase 키 입력 (아래 2번 참고)
cp .env.example .env

# 3) 개발 서버 실행
npm run dev
```

Firebase 키를 아직 입력하지 않은 상태에서도 로그인 화면의 **"로컬 데모 모드로 바로 체험하기"** 버튼을 통해 모든 기능(월간/주간/일간 뷰, 분할 화면, 프로젝트 컬러 등)을 즉시 테스트할 수 있습니다.

---

## 2. Firebase 연동 설정 가이드

### A. Firebase 프로젝트 준비
1. [Firebase Console](https://console.firebase.google.com/)에서 새 프로젝트를 생성합니다.
2. **Authentication** > **Sign-in method**에서 **이메일/비밀번호** 및 **Google** 로그인을 활성화합니다.
3. **Firestore Database**를 생성합니다.
4. **프로젝트 설정 > 일반 > 내 앱(웹)**에서 `firebaseConfig` 값을 복사합니다.

### B. 키 입력 (`.env` 또는 `src/firebase/config.ts`)
프로젝트 루트에 `.env` 파일을 만들고 `.env.example` 형식으로 값을 입력합니다:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef
```

또는 `src/firebase/config.ts`의 fallback 객체에 직접 입력해도 됩니다.

### C. Firestore 보안 규칙 및 인덱스
- `firestore.rules` 파일에 사용자별(`request.auth.uid == userId`) 데이터 격리 규칙이 정의되어 있습니다.
- `firestore.indexes.json` 파일에 컬렉션별 인덱스 정의가 포함되어 있습니다.

---

## 3. Firestore 컬렉션 스키마 (`src/firebase/schema.ts`)

| 컬렉션 | 용도 | 주요 필드 |
|---|---|---|
| `projects` | 프로젝트 마스터 | `userId`, `name`, `color`, `borderColor`, `dotColor`, `textColor`, `description`, `createdAt`, `updatedAt` |
| `schedules` | 단순 일정 (입사, 회식, 연차 등) | `userId`, `date` (`YYYY-MM-DD`), `title`, `createdAt`, `updatedAt` |
| `work_logs` | 매일 업무 일지 | `userId`, `date` (`YYYY-MM-DD`), `projectId`, `title`, `content`, `status` (`in_progress` \| `completed` \| `on_hold`), `createdAt`, `updatedAt` |

---

## 4. 주요 기능 요약

1. **크롬 스타일 탭 & 분할 화면 (`TopNav`, `SplitViewWorkspace`)**
   - `[월별 달력]`, `[주별 달력]`, `[일별 업무일지]` 탭 제공
   - 각 탭 우측 분할 아이콘 클릭 또는 탭을 화면 우측으로 드래그하여 **좌우 분할 보기(Split View)** 활성화
   - 중앙 드래그 바(Resizer)로 좌우 너비 조절 및 우측 패널 `분할 해제` 버튼 지원
2. **프로젝트 마스터 (`ProjectMasterModal`)**
   - 고유 파스텔톤 배경색 자동 배정 및 팔레트 선택
   - 모든 월간/주간/일간 뷰에 동일한 프로젝트 컬러 적용
3. **월별 달력 (`MonthlyView`)**
   - 날짜 칸 상단 클릭으로 별도 팝업 없이 **단순 일정 인라인 추가/수정/삭제**
   - 업무 일지를 `[프로젝트명] 제목` 형태로 프로젝트 배경색과 함께 표시
   - 날짜 또는 업무 클릭 시 일별 업무일지 뷰(분할 모드일 경우 우측 패널)로 즉시 연동
4. **주별 달력 (`WeeklyView` - 가로형 매트릭스)**
   - 월요일~일요일(주말 포함)을 세로 행으로 배치하고, 날짜별 복수 프로젝트는 하위 행으로 확장
   - 프로젝트명, 제목, 세부 내용(줄바꿈/리스트), 진행 상태를 생략 없이 전체 노출
5. **일별 업무 일지 (`DailyView`)**
   - 프로젝트 선택(+ 새 프로젝트 즉시 추가), 제목, 줄바꿈/글머리 기호 지원 에디터, 진행 상태(`진행중`/`완료`/`보류`) 관리
