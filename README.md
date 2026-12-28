# Chat App

claude-sonnet-4-5-20250929 기반 개인 채팅 앱

---

## 1. Supabase 테이블 생성

Supabase 대시보드 → SQL Editor에서 실행:

```sql
CREATE TABLE messages (
  id BIGSERIAL PRIMARY KEY,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  images JSONB,           -- 첨부 이미지 URL 배열 (없으면 NULL)
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS (Row Level Security) 설정
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for service role" ON messages
  FOR ALL USING (true);
```

### 기존 테이블이 이미 있는 경우 (이미지 기능 마이그레이션)

```sql
-- 1) 메시지에 이미지 URL을 저장할 컬럼 추가
ALTER TABLE messages ADD COLUMN IF NOT EXISTS images JSONB;

-- 2) 이미지 파일 저장용 공개 버킷 생성
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-images', 'chat-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;
```

> 버킷은 대시보드(Storage → New bucket → 이름 `chat-images`, **Public** 체크)로 만들어도 됩니다.
> 서버는 service role로 업로드하므로 별도 Storage 정책은 필요 없습니다.

---

## 2. 환경변수 설정

`.env.local.example`을 `.env.local`로 복사 후 값 입력:

```bash
cp .env.local.example .env.local
```

| 변수 | 설명 | 위치 |
|------|------|------|
| `ANTHROPIC_API_KEY` | Anthropic API 키 | console.anthropic.com |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Supabase → Settings → API |
| `SYSTEM_PROMPT` | 시스템 프롬프트 (선택) | 직접 입력 |
| `APP_PASSWORD` | 접속 비밀번호 (12자 이상 필수, 24자 이상 무작위 권장) | 직접 입력 |
| `SESSION_SECRET` | 로그인 쿠키 서명 키 (32자 이상 무작위). 바꾸면 기존 로그인이 모두 풀림 | `openssl rand -base64 32` |

> `APP_PASSWORD`나 `SESSION_SECRET`이 없거나 짧으면 로그인은 500, 나머지 API는 401을 반환합니다.
> 시도 횟수 제한이 없으므로 짧거나 다른 곳에서 쓰는 비밀번호는 피하세요.

---

## 3. 로컬 실행

```bash
npm install
npm run dev
```

→ http://localhost:3000

---

## 4. 기존 대화 시드

앱 실행 후 우측 상단 **"📥 이전 대화 불러오기"** 버튼 클릭
(1회만 실행됨, 이미 데이터가 있으면 건너뜀)

또는 직접 API 호출:
```bash
curl -X POST http://localhost:3000/api/seed  # 로그인 쿠키 필요
```

---

## 5. Vercel 배포

```bash
# Vercel CLI 설치
npm i -g vercel

# 배포
vercel

# 프로덕션 배포
vercel --prod
```

Vercel 대시보드 → Settings → Environment Variables에서
위 환경변수 동일하게 입력 후 재배포.
`APP_PASSWORD`와 `SESSION_SECRET`은 Production과 Preview에 모두 넣어야 합니다.

---

## 구조

```
app/
├── page.tsx              # 채팅 UI (이미지 첨부: 버튼/붙여넣기/드래그앤드롭)
├── login/page.tsx        # 로그인 화면
└── api/
    ├── chat/route.ts     # 메시지 전송 (이미지 → Storage 업로드 + Claude 비전)
    ├── history/route.ts  # 전체 히스토리 조회
    ├── login/route.ts    # 비밀번호 확인 + 세션 쿠키 발급
    ├── logout/route.ts   # 세션 쿠키 삭제
    └── seed/route.ts     # 기존 대화 시드 (1회)
lib/
├── auth.ts               # 세션 토큰 생성/검증
└── supabase.ts           # Supabase 클라이언트
middleware.ts             # 로그인 안 된 요청 차단
data/
└── conversation.json     # 기존 대화 데이터
```
