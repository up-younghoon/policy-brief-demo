# Upstage AX — 5분 정책 브리프 챌린지 (Live Demo)

[`Upstage_AX_LiveDemo_Spec_v1.md`](./Upstage_AX_LiveDemo_Spec_v1.md) 의 UI/UX
요구사항(§8)을 그대로 구현한 **프론트엔드 전용 데모**입니다.
백엔드(Solar Pro · Document AI · Vector DB) 풀스택 구현(스펙 §3~§7) 전,
**라이브 데모 화면 자체를 먼저 검증·배포**하기 위한 프로젝트입니다.

## 무엇이 들어 있고, 무엇이 빠졌나

| 영역 | 상태 |
|---|---|
| 데모 화면 (스트리밍, 5섹션 차오름, 출처 패널, 카운트다운, 사회자 컨트롤) | ✅ 구현 |
| Pre-flight 화이트리스트 시나리오 (성남시·용산구 2건) | ✅ 사전 검증 데이터로 시뮬레이션 |
| SSE 스트리밍 프로토콜 (스펙 §4.6) | ✅ Mock 구현 (Edge Runtime) |
| 업스테이지 디자인 가이드 (Pretendard, 보라+네이비/그레이) | ✅ 적용 |
| 실제 Solar Pro · Document AI 호출 | ❌ 백엔드 작업(스펙 §3~§7) |
| Vector DB · 데이터 수집 파이프라인 | ❌ 백엔드 작업 |

## 로컬 실행

```bash
npm install
npm run dev
# → http://localhost:3000
```

## 비밀번호 게이트

사이트 전체가 비밀번호 게이트로 보호됩니다 (`middleware.ts`).

- 환경변수 `ACCESS_PASSWORD` 와 일치해야 접속 허용
- 인증 시 24시간 유효한 httpOnly 쿠키 발급
- `ACCESS_PASSWORD` 미설정 시 게이트 자동 비활성 (로컬 개발 편의)

로컬 개발 시:

```bash
cp .env.example .env.local
# .env.local 의 ACCESS_PASSWORD 값을 원하는 비밀번호로 수정
```

## Vercel 배포

1. **GitHub 연결 (Vercel 대시보드)**
   - https://vercel.com/new → GitHub 저장소 import
   - Framework: Next.js (자동 감지)
2. **환경변수 등록 (필수)**
   - Project Settings → Environment Variables
   - `ACCESS_PASSWORD` = `여기에_원하는_비밀번호` (Production·Preview·Development 모두 체크)
3. Deploy 클릭

또는 Vercel CLI:

```bash
npm i -g vercel
vercel              # 첫 배포 (로그인 + 프로젝트 연결)
vercel env add ACCESS_PASSWORD   # 비밀번호 등록
vercel --prod       # 프로덕션 배포
```

> 비밀번호 변경은 Vercel 대시보드의 환경변수 수정 + Redeploy 1회로 적용.

## 페이지 구조

- `/` — 지자체·주제 선택 (화이트리스트 chip)
- `/demo?region=...&topic=...&presenter=...&speed=1` — 라이브 스트리밍 화면

`speed` 파라미터로 데모 속도 조절 가능 (리허설용):
- `?speed=1` — 스펙 권장(약 2분 30초)
- `?speed=4` — 빠른 점검(약 35초)

## 백엔드 연결 시 변경 포인트

`app/api/stream/route.ts` 의 SSE 응답을 실제 Solar Pro 5섹션 병렬 호출 +
검증 레이어 결과로 교체하면 됩니다. 이벤트 포맷(`phase` / `section_start` /
`token` / `section_complete` / `complete`)은 스펙 §4.6 그대로이므로
프론트엔드는 무수정.

## 디자인 토큰

- 폰트: **Pretendard Variable** (CDN 로드)
- Primary: `upstage-500 #8157FF`
- 본문: `navy-900 #1A2138`
- 출처 링크: `teal-600` underline (스펙 §8.5)
- 추가 확인 필요: `navy-50` 배경 + italic
- 경고/주의: `amber-50` 박스
