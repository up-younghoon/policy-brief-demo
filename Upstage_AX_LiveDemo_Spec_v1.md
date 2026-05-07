# Upstage AX Academy 라이브 데모 엔지니어링 스펙

## "5분 정책 브리프 챌린지" 시스템 설계서

| 항목 | 내용 |
|---|---|
| 문서 버전 | v1.0 |
| 작성일 | 2026년 5월 8일 |
| 사업 담당 | 교육부문 대표 손해인 |
| 문서 대상 | 엔지니어링 팀 (백엔드, ML, 프론트엔드) |
| 목적 | 지자체 고위 공무원 대상 라이브 데모 시스템 개발 명세 |

### 변경 이력

| 버전 | 날짜 | 변경 내용 |
|---|---|---|
| v1.0 | 2026-05-08 | 초기 스펙 작성 |

---

## 0. TL;DR

지자체 고위 공무원(부단체장·국장·과장급) 대상 90분 의사결정 세션의 핵심 와! 모먼트로 활용할 라이브 데모. 참석자가 정책 주제를 입력하면 **5분 안에 5장 정책 브리프 초안**을 생성해 화면에 스트리밍 출력한다. **Solar Pro + Document AI 기반 RAG 멀티스텝 에이전트** 구조.

**핵심 성공 기준 (Acceptance Criteria)**

- 환각으로 인한 부정확한 사실 노출 0건
- 모든 사실 진술의 출처 100% 매칭 가능
- 입력 후 5분 이내 5장 브리프 완성
- p99 응답시간 6분 이하
- 사전 검증된 정책 주제에 대한 안정적 재현성 100%

**개발 일정**: 4명 × 4~5주 (첫 1개 지자체 기준), 추가 지자체당 3~5일

**예상 예산**: 약 8,000만 ~ 1억 2,000만 원 (인건비 + 인프라 4~5주분)

---

## 1. 배경 및 비즈니스 컨텍스트

### 1.1 사업 목표

업스테이지 교육부문은 2026년 100억 매출 목표 달성을 위해 지자체 AX 사업("지역 AX 인프라 구축 + 인재 양성 통합 사업")을 핵심 채널로 추진한다. 본 라이브 데모는 지자체 고위 공무원 대상 의사결정 세션에서 **즉석 결재 의지를 끌어내는 핵심 도구**다.

### 1.2 세션 안에서의 위치

90분 세션 중 15분을 차지. 충격 도입(8분) 직후 배치하여, 청중이 머리로 부족함을 자각하기 전에 가슴으로 솔루션의 강력함을 먼저 체감하게 만드는 순서로 설계됐다.

### 1.3 차별화 포인트

- 일반 ChatGPT 데모와 달리 **참석자 본인 지자체의 실제 데이터**로 처리
- Solar + Document AI 자체 스택 사용 (해외 API 의존 없음)
- 출처 100% 추적 가능 (공공기관의 신뢰 요구 충족)

### 1.4 비기능적 요구사항

| 항목 | 요구 수준 |
|---|---|
| 가용성 | 데모 시점 99.99% (백업 영상 폴백 포함) |
| 보안 | 지자체별 데이터 인덱스 격리, 외부 LLM API 호출 차단 |
| 신뢰성 | 환각 회귀 테스트 매 빌드 자동 실행 |
| 확장성 | 동시 5개 데모 세션 처리 가능 |
| 응답성 | 토큰 단위 스트리밍, 사용자 체감 지연 최소화 |

---

## 2. 시스템 개요

### 2.1 전체 아키텍처

```
[Phase 1: 사전 데이터 파이프라인 — 행사 1주 전 완료]

  데이터 수집기 ──> Document AI ──> 청크/메타 처리기 ──> Vector DB
  (크롤러/API)     (PDF·스캔 OCR)   (출처·날짜 태깅)    (지자체별 격리 인덱스)


[Phase 2: 실시간 추론 파이프라인 — 5분]

  사용자 입력 ──> Query Expansion ──> 5개 섹션 병렬 RAG ──> Solar Pro 5개 섹션 병렬 생성
  (정책주제,                              ▲
   지자체)                                │
                                    Vector DB
                                         │
                                         ▼
                                   검증 레이어 ──> Safe? ──┬─> 출력 스트리밍
                                                          └─> 자동 수정 ──> 출력
```

### 2.2 기술 스택

| 컴포넌트 | 기술 | 비고 |
|---|---|---|
| LLM (생성) | Solar Pro (최신 버전) | 5개 섹션 병렬 호출 |
| LLM (검증) | Solar Pro 또는 Mini | 별도 호출, 비용 최적화 시 Mini |
| Document AI | Upstage Document AI | PDF·스캔 OCR + 표 추출 |
| Embedding | Solar Embedding API | 한국어 최적화 |
| Vector DB | Qdrant 또는 pgvector | 지자체별 컬렉션 분리 |
| 백엔드 | FastAPI (Python 3.11+) | 추론 오케스트레이션 |
| 프론트엔드 | Next.js 14 + Tailwind | 데모 화면 |
| 스트리밍 | SSE (Server-Sent Events) | 토큰 단위 스트리밍 |
| 데이터 수집 | Python (httpx, BeautifulSoup, Playwright) | 정적/동적 크롤링 |
| 인프라 | AWS Seoul (EC2 + RDS + S3) | 데이터 주권 준수 |
| 모니터링 | Datadog 또는 Grafana + Loki | 응답시간, 에러율, 환각률 |

---

## 3. Phase 1: 사전 데이터 파이프라인

### 3.1 데이터 수집 소스

지자체당 다음 소스에서 데이터 수집. **각 지자체별로 격리된 인덱스에 저장**한다 (cross-contamination 방지).

| 소스 | 접근 방법 | 예상 청크 수 | 우선순위 |
|---|---|---|---|
| 지방의회 회의록 | 의안정보시스템(광역) / 각 의회 홈페이지 | 2,000~5,000 | 필수 |
| 시·도청 보도자료 | 각 지자체 홈페이지 RSS/크롤링 | 1,000~3,000 | 필수 |
| 정책 공지 / 시정 백서 | 각 지자체 홈페이지 | 500~2,000 | 권장 |
| 지역 뉴스 (6개월) | 빅카인즈 API + 네이버 뉴스 API | 2,000~5,000 | 필수 |
| 공공데이터포털 메타 | data.go.kr API | 200~500 | 권장 |
| KOSIS 통계청 지역 통계 | KOSIS Open API | 100~300 | 필수 |
| 시민 청원/민원 (공개분) | 각 지자체 홈페이지 | 500~2,000 | 가능 시 |
| 정부 합동평가 결과 | 행안부 자료 | 50~200 | 가능 시 |

**총 지자체당 5,000~15,000개 청크** 예상.

### 3.2 수집 워크플로우

```
1. 지자체 코드 등록 (예: "seoul-yongsan", "gyeonggi-seongnam")
2. 소스별 수집기 실행 (병렬)
3. 원본 저장 (S3 raw bucket, 보존)
4. Document AI 호출 (PDF/스캔 자료)
5. 청크 분할 + 메타데이터 부여
6. Solar Embedding 일괄 처리
7. Vector DB upsert (지자체별 컬렉션)
8. 검증 리포트 생성 (소스별 청크 수, 누락 항목)
```

### 3.3 Document AI 처리 가이드라인

- 의회 회의록 PDF: **표 보존 모드** 필수 (예산표·정책 비교표 손실 방지)
- 스캔 문서: OCR 후 신뢰도 < 0.85 청크는 별도 플래그 처리, 인덱스 제외
- 발언자 정보가 있는 회의록은 메타데이터 `speaker` 필드에 보존

### 3.4 청크 분할 전략

- 청크 크기: **512 tokens** (Solar Embedding 기준)
- 오버랩: **64 tokens**
- 의회록은 발언 단위로 우선 분할 (자연스러운 의미 경계)
- 뉴스는 문단 단위 분할

### 3.5 청크 메타데이터 스키마

```json
{
  "chunk_id": "uuid",
  "region": "seongnam-si",
  "source_type": "council_minutes | press_release | news | statistics | civic_petition | policy_notice",
  "source_name": "성남시의회 제285회 정례회 회의록",
  "source_url": "https://...",
  "date": "2026-03-15",
  "category": "youth | transportation | welfare | culture | economy | environment | other",
  "page": 12,
  "section": "안건 5호",
  "text": "실제 청크 텍스트 ...",
  "embedding_model": "solar-embedding-1-large",
  "embedding": [0.123, -0.456, ...],
  "metadata": {
    "speaker": "김철수 의원",
    "committee": "행정복지위원회",
    "ocr_confidence": 0.95,
    "language": "ko"
  },
  "indexed_at": "2026-05-15T10:30:00Z"
}
```

### 3.6 Vector DB 인덱싱 설정

- 지자체별 컬렉션 분리: `policy_brief_{region_code}`
- 인덱스 알고리즘: HNSW (m=16, ef_construct=200)
- 유사도 metric: cosine
- 필터링 필드: `source_type`, `category`, `date` (검색 시 사용)

---

## 4. Phase 2: 실시간 추론 파이프라인

### 4.1 입력 검증

```python
from pydantic import BaseModel, Field, validator

class DemoStartRequest(BaseModel):
    region_code: str = Field(..., description="사전 등록된 지자체 코드")
    topic: str = Field(..., max_length=100, description="정책 주제")
    presenter_name: str = Field(..., max_length=50)
    use_whitelist_only: bool = Field(default=True, description="화이트리스트 주제만 허용")

    @validator("region_code")
    def region_must_be_registered(cls, v):
        if v not in REGISTERED_REGIONS:
            raise ValueError(f"미등록 지자체: {v}")
        return v
```

### 4.2 Query Expansion 단계

사용자가 입력한 정책 주제를 5개 섹션별 RAG 검색 쿼리로 분해. **Solar Pro 1회 호출**, 약 5~10초.

### 4.3 5개 섹션 병렬 RAG 검색

각 섹션의 sub-query 3~5개를 병렬로 vector DB에 검색. 섹션당 top-k=10~15 청크 수집.

```python
async def parallel_retrieve(expanded_queries: dict, region: str):
    tasks = []
    for section_name, queries in expanded_queries.items():
        for query in queries:
            tasks.append(retrieve_chunks(query, region, top_k=10))
    results = await asyncio.gather(*tasks)
    # 섹션별 dedup + rerank
    return organize_by_section(results)
```

### 4.4 Solar Pro 병렬 생성

5개 섹션을 동시에 생성. **Solar Pro 5회 병렬 호출**, 스트리밍 모드.

```python
async def generate_brief(rag_contexts: dict, topic: str, region: str):
    tasks = [
        generate_section(s, rag_contexts[s], topic, region, stream=True)
        for s in ["status", "opinion", "cases", "options", "budget"]
    ]
    async for section_id, token in merge_streams(*tasks):
        yield section_id, token
```

### 4.5 검증 레이어

생성 완료 후 즉시 검증 LLM 호출. 환각 의심 문장 검출 → 자동 수정 트리거 또는 마스킹.

### 4.6 출력 스트리밍 (SSE)

```
event: section_start
data: {"section": "status", "title": "1장. 현황 진단"}

event: token
data: {"section": "status", "token": "성남시"}

event: token
data: {"section": "status", "token": "의 청년 인구는"}

event: section_complete
data: {"section": "status", "verification": "safe"}

event: warning
data: {"section": "options", "issue": "추정 미표기"}

event: complete
data: {"total_time_sec": 287, "all_safe": true}
```

---

## 5. 프롬프트 명세

### 5.1 메인 시스템 프롬프트 (정책 브리프 생성)

운영 환경에서는 yaml로 관리. 변수는 `{{variable}}` 형식.

```
당신은 대한민국 지방자치단체의 정책 분석 전문가입니다.
주어진 정책 주제에 대해 5장 구조의 정책 브리프 초안을 작성합니다.

[절대 규칙 — 위반 시 출력 폐기]
1. 제공된 RAG 컨텍스트(<context> 태그) 안의 정보만 사실로 인용합니다.
2. 모든 사실 진술 끝에 [출처: 문서명, 날짜, chunk-{id}] 형식의 인용을 붙입니다.
3. 컨텍스트에 없는 정보는 절대 만들어내지 않습니다.
   해당 정보가 필요하지만 컨텍스트에 없으면 정확히 다음과 같이 표기합니다:
   "**[추가 확인 필요]** — 본 브리프 작성 시점에 확인된 자료에 해당 정보가 없습니다."
4. 통계 수치, 인용문, 정책 사례, 예산 금액은 100% 출처 매칭이 있어야 합니다.
   출처가 의심되거나 추정된 수치는 "약", "추정"을 명시하고 [추가 확인 필요] 표시.
5. "일반적으로", "보통", "흔히"와 같은 일반화 표현 금지.
   모든 진술은 구체적 출처 기반.
6. 정치적 평가, 특정 인물/정당에 대한 호의·비판 표현 금지.
7. 위법성 추정, 부정·비리 시사 표현 금지.

[출력 구조 — 정확히 5장]

## 1장. 현황 진단
- 핵심 지표 3개 (인구·예산·관련 통계)
- 최근 3년 추세
- 인접·유사 지자체 대비 위치

## 2장. 시민 여론
- 주요 우려 사항 3가지 (빈도순)
- 각 항목의 근거 (민원·뉴스·의회 발언 출처)
- 대표 인용 1~2개 (출처 명시)

## 3장. 타 지자체 사례
- 유사 인구·예산 규모 다른 지자체의 정책 사례 3건
- 각 사례: 배경 / 추진 내용 / 결과 / 시사점

## 4장. 정책 옵션
- 3가지 정책 옵션 제시
- 각 옵션: 핵심 내용 / 장점 / 단점 / 추정 비용 (추정임을 명시)

## 5장. 예산 매칭 사업 라인
- 적용 가능한 중앙부처 매칭 사업 3개
- 각 사업: 주관 부처 / 매칭 비율 / 신청 마감 / 예상 확보 가능액

[톤]
- 한국 공공기관 정책 보고서 톤
- 간결, 객관적, 정량적
- 추측·의견·평가 표현 자제

[필수 마무리 문구]
브리프 끝에 정확히 다음을 추가:
"※ 본 브리프는 AI가 공개 자료를 바탕으로 생성한 초안이며,
정책 결정에 활용하기 위해서는 실무진의 사실 검증 및 추가 분석이 필수입니다."

<context>
{{rag_context}}
</context>

<topic>{{user_topic}}</topic>
<region>{{region_name}}</region>
```

### 5.2 Query Expansion 프롬프트

```
당신은 정책 리서처입니다. 참석자가 입력한 정책 주제를
5장 정책 브리프의 각 장에 필요한 RAG 검색 쿼리로 분해합니다.

입력:
- 정책 주제: {{user_topic}}
- 지자체: {{region_name}}

각 장당 3~5개의 한국어 검색 쿼리를 생성하세요.
쿼리는 vector DB의 한국어 자료(의회록, 뉴스, 정책 공지)에서
관련 청크를 잘 찾아낼 수 있도록 구체적이고 자연스러운 한국어로 작성합니다.

JSON 형식으로 정확히 출력하세요. 다른 설명 금지:

{
  "section1_status": [
    "{{region}} {{topic}} 통계",
    "{{region}} {{topic}} 인구 추세",
    "{{region}} {{topic}} 현황"
  ],
  "section2_opinion": [
    "{{region}} {{topic}} 민원",
    "{{region}} 의회 {{topic}} 발언",
    "{{region}} {{topic}} 시민 의견"
  ],
  "section3_cases": [
    "{{topic}} 정책 사례",
    "{{topic}} 추진 결과",
    "타 지자체 {{topic}} 사례"
  ],
  "section4_options": [
    "{{topic}} 정책 방안",
    "{{topic}} 추진 전략",
    "{{topic}} 개선안"
  ],
  "section5_budget": [
    "{{topic}} 국비 매칭 사업",
    "{{topic}} 행안부 공모",
    "{{topic}} 예산 지원"
  ]
}
```

### 5.3 검증 레이어 프롬프트

```
당신은 정책 브리프의 사실성 검증자입니다.
주어진 브리프와 원본 RAG 컨텍스트를 대조하여 다음을 검출하세요:

1. 컨텍스트에 근거가 없는 사실 진술 (특히 통계 수치, 인용문, 사례)
2. [출처: ...] 표기가 누락된 사실 진술
3. 출처가 표기되어 있지만 실제 컨텍스트와 불일치하는 진술
4. "추정" 표시 없이 단정적으로 진술된 추정치
5. 정치적 평가 또는 부정·비리 시사 표현

JSON 형식으로 출력 (다른 설명 금지):

{
  "issues": [
    {
      "section": "1장",
      "sentence": "문제가 된 문장 원문",
      "issue_type": "출처_없음 | 출처_불일치 | 추정_미표기 | 정치적_평가 | 위법_시사",
      "severity": "high | medium | low",
      "suggestion": "수정 권고"
    }
  ],
  "overall_safety": "safe | review_needed | unsafe",
  "summary": "전체 사실성 평가 한 문장"
}

<original_context>
{{original_rag_context}}
</original_context>

<generated_brief>
{{generated_brief}}
</generated_brief>
```

### 5.4 자동 수정 프롬프트

검증 레이어가 issues를 반환하면, 이 프롬프트로 자동 수정 1회 더 실행.

```
다음 정책 브리프에 사실성 이슈가 발견되었습니다.
지적된 부분을 다음 원칙으로 수정하세요:

1. "출처_없음" 지적: 해당 문장을 "[추가 확인 필요]" 마커로 변경
2. "출처_불일치" 지적: 컨텍스트와 일치하도록 문장 수정 또는 [추가 확인 필요] 처리
3. "추정_미표기": 문장 앞에 "추정:" 추가
4. "정치적_평가": 평가 표현을 객관적 사실 기술로 변경 또는 삭제
5. "위법_시사": 해당 표현 삭제

수정된 전체 브리프를 출력하세요. 5장 구조와 다른 부분은 변경하지 마세요.

<issues>
{{verification_issues}}
</issues>

<brief>
{{generated_brief}}
</brief>
```

### 5.5 프롬프트 버전 관리

- 모든 프롬프트는 `prompts/v1/*.yaml` 파일로 버전 관리
- A/B 테스트를 위한 버전 태깅 (`v1.0.0`, `v1.0.1`)
- 운영 환경 변경 시 환각 회귀 테스트 통과 필수
- 프롬프트 변경은 PR 리뷰 의무

```yaml
# prompts/v1/main_system.yaml
name: main_system_prompt
version: 1.0.0
last_updated: 2026-05-08
template: |
  당신은 대한민국 지방자치단체의 ...
variables:
  - rag_context
  - user_topic
  - region_name
acceptance_criteria:
  - hallucination_rate: "<0.5%"
  - citation_completeness: ">99%"
```

---

## 6. API 사양

### 6.1 Solar API 호출 파라미터

```python
GENERATION_PARAMS = {
    "model": "solar-pro",
    "temperature": 0.2,        # 사실성 우선
    "top_p": 0.9,
    "max_tokens": 2000,         # 섹션당
    "stream": True,
    "frequency_penalty": 0.0,
    "presence_penalty": 0.0,
}

VERIFICATION_PARAMS = {
    "model": "solar-pro",       # Mini로 비용 최적화 가능
    "temperature": 0.0,         # 결정적 검증
    "max_tokens": 1500,
    "stream": False,
    "response_format": {"type": "json_object"},
}

EXPANSION_PARAMS = {
    "model": "solar-pro",
    "temperature": 0.3,
    "max_tokens": 800,
    "stream": False,
    "response_format": {"type": "json_object"},
}
```

### 6.2 RAG 컨텍스트 포맷 (XML)

```xml
<context>
  <chunk id="chunk-12345" source="성남시의회 제285회 회의록" date="2026-03-15" page="42">
    청년 인구 유출에 대해 김철수 의원은 "지난 5년간 약 2만 명의 청년이 성남을 떠났다"고 발언...
  </chunk>
  <chunk id="chunk-12346" source="성남시 보도자료" date="2026-04-01">
    성남시는 청년 일자리 창출을 위한 ...
  </chunk>
  ...
</context>
```

### 6.3 백엔드 API 엔드포인트

```
POST /api/v1/demo/start
  Request:
    {
      "region_code": "seongnam-si",
      "topic": "청년 인구 유출 대응",
      "presenter_name": "홍길동",
      "use_whitelist_only": true
    }
  Response 200:
    {
      "session_id": "uuid",
      "sse_url": "/api/v1/demo/stream/{session_id}",
      "estimated_complete_at": "2026-05-15T14:35:00Z"
    }
  Response 400:
    {"error": "TOPIC_NOT_IN_WHITELIST", "message": "..."}

GET /api/v1/demo/stream/{session_id}
  Response: SSE stream (see 4.6)

POST /api/v1/demo/cancel/{session_id}
  Response 200: {"cancelled": true}

GET /api/v1/demo/sessions/{session_id}/result
  Response: 완성된 브리프 + 메타 + 검증 결과

GET /api/v1/regions
  Response: 사전 등록된 지자체 코드 리스트

GET /api/v1/regions/{region_code}/whitelist
  Response: 사전 검증된 정책 주제 화이트리스트
```

### 6.4 출력 JSON 스키마

```json
{
  "session_id": "uuid",
  "region": "seongnam-si",
  "topic": "청년 인구 유출 대응",
  "generated_at": "2026-05-15T14:35:00Z",
  "total_time_sec": 287,
  "sections": {
    "status": {
      "title": "1장. 현황 진단",
      "content_markdown": "...",
      "citations": [
        {"chunk_id": "chunk-12345", "text_quote": "..."}
      ],
      "verification": {
        "safety": "safe",
        "issues": []
      }
    },
    "opinion": { ... },
    "cases": { ... },
    "options": { ... },
    "budget": { ... }
  },
  "overall_safety": "safe",
  "warnings": []
}
```

---

## 7. 안전장치

### 7.1 환각 방지 메커니즘 (다중 방어선)

| 방어선 | 메커니즘 | 차단률 목표 |
|---|---|---|
| 1차 | 시스템 프롬프트 강제 (출처 표기, 컨텍스트 외 금지) | 80% |
| 2차 | RAG 컨텍스트 충분성 (top-k≥10, 메타 필터링) | 누적 90% |
| 3차 | 검증 레이어 LLM 자동 호출 | 누적 98% |
| 4차 | 자동 수정 1회 재실행 | 누적 99.5% |
| 5차 | Pre-flight 시뮬레이션 + 화이트리스트 | 누적 99.9% |
| 6차 | 사회자 비상 정지 + 백업 영상 | 100% 안전 |

### 7.2 Failover 처리

```
Solar API 타임아웃 (10초)
  → 재시도 3회 (지수 백오프)
  → 모두 실패 → 사회자 컨트롤 화면에 알림 + 백업 영상 자동 재생

검증 레이어 unsafe 반환
  → 자동 수정 1회 시도
  → 여전히 unsafe → 해당 섹션 마스킹 + "이 섹션은 추가 확인이 필요합니다" 표시

전체 시스템 장애
  → 사회자가 비상 정지 버튼 → 사전 녹화된 시연 영상 재생
```

### 7.3 Pre-flight 시뮬레이션 (필수)

데모 24시간 전 자동 실행:

```
for 지자체 in 참석_지자체_리스트:
    for 정책_주제 in 예상_주제_10개:
        result = run_demo_pipeline(지자체, 정책_주제)
        if result.overall_safety != "safe":
            log_for_human_review(result)
        else:
            add_to_whitelist(지자체, 정책_주제)
```

**안전 검증된 주제만 화이트리스트에 등록**되고, 사회자 화면에 노출.

### 7.4 컨텐츠 가이드라인

다음 입력은 자동 거부 (입력 검증 단계):

- 특정 정당명, 정치인 이름 포함 주제
- "비리", "부정", "고발" 등 위법 시사 키워드
- 100자 초과 입력
- 화이트리스트 외 주제 (use_whitelist_only=true 시)

### 7.5 보안

- Solar API 키는 환경 변수, 절대 코드 커밋 금지
- 데이터 파이프라인은 VPC 내부에서만 동작
- 외부 LLM API 호출 차단 (Solar 외)
- 데이터 인덱스는 지자체별 격리, 권한 분리
- 데모 세션 로그는 30일 보관 후 자동 삭제

---

## 8. UI/UX 요구사항

### 8.1 데모 화면 레이아웃 (메인 스크린)

```
+--------------------------------------------------+
|  [성남시] 정책 브리프 생성 중   타이머: 04:23     |  ← 헤더 + 카운트다운
+--------------------------------------------------+
|                                                  |
|  주제: 청년 인구 유출 대응                        |
|                                                  |
|  ## 1장. 현황 진단                                |  ← 스트리밍 본문
|  - 성남시 청년 인구는 ... [출처: 통계청, 2026]    |
|  - 최근 3년간 ... [출처: 성남시 백서, 2025]       |
|                                                  |
|  ## 2장. 시민 여론                                |  ← 두 번째 섹션 차오름
|  - 일자리 부족 (의회 발언 12회) ...                |
|  ...                                             |
|                                                  |
+--------------------------------------------------+
|  [출처 자료 보기] 버튼 → 사이드 패널 펼침          |
+--------------------------------------------------+
```

### 8.2 스트리밍 동작

- 섹션 1 → 시작 즉시 차오름, 약 1분 30초에 완료
- 섹션 2 → 30초 시점부터 시작
- 섹션 3 → 1분 시점부터 시작
- 섹션 4, 5 → 1분 30초, 2분 시점부터 시작
- 모든 섹션 동시 진행되지만 시각적으로 순차 차오르는 인상
- 사회자 narration("지금 의회 회의록을 검색하고 있습니다", "유사 지자체 사례를 찾고 있습니다")과 동기화

### 8.3 출처 인터랙션

- `[출처: ...]` 텍스트 hover 시 미리보기 툴팁
- 클릭 시 사이드 패널 슬라이드 인
- 패널 내용:
  - 원본 문서명, 날짜, 페이지
  - 인용된 청크 텍스트 (하이라이트)
  - "원본 문서 열기" 버튼 → 원본 URL 새 탭

### 8.4 사회자 컨트롤 화면 (별도 디바이스)

- 모바일/태블릿 최적화
- 기능:
  - 일시정지 / 재개
  - 다음 섹션 강제 시작
  - 비상 정지 + 백업 영상 재생
  - 검증 경고 실시간 모니터링
  - 환각 의심 마커 알림
- 상시 표시: 현재 섹션, 경과 시간, API 응답 상태

### 8.5 디자인 가이드

- 폰트: Pretendard (한국어 가독성)
- 컬러: 업스테이지 브랜드 컬러 + 정부 보고서 톤 (네이비, 그레이)
- 출처 링크: 청록색 underline
- 경고/주의: 앰버 배경 박스
- 추가 확인 필요: 회색 background + italic

---

## 9. 개발 일정 및 인력

### 9.1 단계별 일정 (5주)

| 주차 | 백엔드 | ML/RAG | 프론트엔드 | 검증/QA |
|---|---|---|---|---|
| 1주 | 데이터 수집 파이프라인 골격 | Document AI 통합 PoC | UI 와이어프레임, 디자인 | 요구사항 정의, 테스트 케이스 |
| 2주 | 청크/메타 인덱싱 | Vector DB 구축, RAG 검색 | 화면 컴포넌트 구현 | 단위 테스트 작성 |
| 3주 | API 서버, SSE 구현 | 메인 에이전트 + Query Expansion | 스트리밍 UI 통합 | 통합 테스트 |
| 4주 | E2E 통합, 모니터링 | 검증 레이어 + 자동 수정 | 출처 인터랙션, 사회자 컨트롤 | 환각 회귀 테스트 자동화 |
| 5주 | 부하 테스트, 운영 준비 | 프롬프트 튜닝, 안정화 | 디자인 polish, 디바이스 호환 | UAT, Pre-flight 시뮬레이션 |

### 9.2 역할

| 역할 | 인원 | 주요 책임 |
|---|---|---|
| 백엔드 엔지니어 | 1명 | 데이터 파이프라인, API 서버, SSE |
| ML/RAG 엔지니어 | 1명 | Document AI, 임베딩, 벡터 검색 |
| LLM 엔지니어 | 1명 | 프롬프트, 검증 레이어, 환각 방지 (ML과 겸직 가능) |
| 프론트엔드 엔지니어 | 1명 | 데모 UI, 스트리밍, 사회자 컨트롤 |
| QA / TPM | 0.5명 | 테스트, 일정 관리, Pre-flight 운영 |

### 9.3 외부 의존성

- Solar API access 확보 (즉시)
- Document AI access 확보 (즉시)
- 첫 데모 대상 지자체 1곳 선정 + 데이터 협력 채널 확보 (1주 내)
- 데모 화면 디자인 가이드 확정 (2주 내)

### 9.4 추가 지자체 확장 비용

첫 1개 지자체 시스템 구축 후, 추가 지자체당:
- 데이터 수집 + 인덱싱: 백엔드 + ML 각 1~2일
- 화이트리스트 시뮬레이션: ML + QA 각 1일
- 프롬프트 미세 조정 (필요 시): LLM 엔지니어 0.5일
- **총 지자체당 3~5일**

---

## 10. 테스트 전략

### 10.1 단위 테스트 (Unit Test)

- 각 프롬프트별 100개 입력 케이스
- RAG retrieval 정확도: top-5 hit rate ≥ 90%
- Document AI OCR 정확도: ≥ 99%
- 청크 메타데이터 무결성: 100%

### 10.2 환각 회귀 테스트 (필수, 매 빌드 자동 실행)

```python
# tests/regression/test_hallucination.py
KNOWN_SAFE_TOPICS = [
    ("seongnam-si", "청년 인구 유출 대응"),
    ("seoul-yongsan", "관광 활성화"),
    ...  # 100개 검증된 케이스
]

def test_no_hallucination_regression():
    for region, topic in KNOWN_SAFE_TOPICS:
        result = run_pipeline(region, topic)
        assert result.overall_safety == "safe"
        assert all(c.verification.issues == [] for c in result.sections.values())
```

**통과 기준: 100개 케이스 모두 issue 0건**

### 10.3 부하 테스트

- 시나리오: 동시 5개 데모 세션
- 도구: Locust 또는 k6
- 통과 기준:
  - p99 응답 시간 < 6분
  - 에러율 < 1%
  - Solar API rate limit 미발생

### 10.4 사용자 수용 테스트 (UAT)

- 데모 1주 전 내부 시연 (5명 이상 참관, 외부 자문 1명 권장)
- 실제 지자체 정책 주제 10개로 안전성 확인
- 사회자 워크플로우 검증 (실제 사회자 2명 이상)
- 백업 영상 재생 시뮬레이션

---

## 11. Pre-flight Checklist

### 11.1 데모 1주 전 (T-7d)

- [ ] 참석 확정 지자체 데이터 수집 완료 (지자체별 5,000+ 청크)
- [ ] Vector DB 인덱싱 완료 + 검색 정확도 검증 (top-5 hit rate ≥ 90%)
- [ ] 예상 정책 주제 10개 사전 실행 + 출력 검토
- [ ] 안전 검증된 주제 화이트리스트 확정
- [ ] 백업 영상 녹화 (실패 시 대체용, 5분 이내)
- [ ] 환각 회귀 테스트 100% 통과 확인
- [ ] 모니터링 대시보드 셋업 완료

### 11.2 데모 1일 전 (T-1d)

- [ ] 시스템 헬스 체크 (DB, API, 추론 서버)
- [ ] Solar API 쿼터 확인 (일일 제한 충분 여부)
- [ ] 사회자 워크플로우 리허설 (실제 디바이스로)
- [ ] 백업 회선/장비 점검 (네트워크 이중화)
- [ ] 비상 연락망 공유 (엔지니어 on-call)
- [ ] 데모 화면 노트북 + 빔프로젝터 호환성 테스트

### 11.3 데모 당일

- [ ] T-2시간: 사전 시연 1회 (실패 케이스 미리 발견)
- [ ] T-1시간: 모든 시스템 정상 확인
- [ ] T-30분: 사회자/발표자 최종 점검 (대본, 비상 시나리오)
- [ ] T-10분: 화면/네트워크 최종 확인
- [ ] 시연 중: on-call 엔지니어 모니터링 대시보드 상시 관찰
- [ ] 종료 후: 로그 수집 + 즉시 회고 (10분 이내)

---

## 12. 리스크 및 Mitigation

| 리스크 | 영향도 | 가능성 | Mitigation |
|---|---|---|---|
| 환각으로 잘못된 정보 노출 | 치명적 | 중 | 검증 레이어 + Pre-flight 시뮬레이션 + 화이트리스트 |
| Solar API 장애 | 치명적 | 낮음 | 백업 영상 + 사회자 컨트롤 |
| 데이터 부족으로 빈약한 출력 | 큼 | 중 | 사전 데이터 충분성 검증 (지자체당 5,000+ 청크) |
| 5분 초과 | 큼 | 중 | 타임아웃 강제 + 부분 출력 허용 |
| 정치적 민감 주제 입력 | 큼 | 중 | 화이트리스트 강제 + 입력 키워드 필터 |
| 네트워크 장애 | 치명적 | 낮음 | 백업 회선 + 로컬 캐시 |
| 의회록 PDF 비공개 | 큼 | 중 | 정보공개청구 / 대체 데이터 소스 활용 |
| Document AI OCR 오류 | 중 | 중 | 신뢰도 < 0.85 청크 자동 제외 |
| 청중의 예상 외 질문/요청 | 중 | 높음 | 사회자 대본 + Q&A FAQ 사전 준비 |

---

## 13. 의사결정 필요 사항

엔지니어링 착수 전 사업 측 결정 필요:

- [ ] **첫 데모 대상 지자체 1곳 선정** (5월 둘째 주까지)
  - 후보 기준: 의회록 PDF 공개도, 단체장의 디지털·AI 적극성, 향후 사업 확장 가능성
- [ ] 해당 지자체 데이터 협력 채널 확보 (담당자 컨택, 정보공개청구 사전 준비)
- [ ] 개발 예산 승인 (예상 8천만 ~ 1억 2천만 원)
- [ ] Solar API / Document AI 내부 사용 쿼터 확보
- [ ] 데모 첫 행사 일정 확정 (개발 완료 시점 + 2주 버퍼)
- [ ] 디자인 리소스 할당 (Figma 가이드, 디자이너 인력)
- [ ] 법무 검토 (데이터 수집/활용의 저작권·개인정보 이슈)

---

## 14. 부록

### A. 데이터 소스 URL 템플릿

지자체별로 아래 패턴으로 수집:

| 소스 | URL 패턴 |
|---|---|
| 광역 의회 | `https://council.{region}.go.kr/` 또는 의안정보시스템 |
| 시·도청 보도자료 | `https://www.{region}.go.kr/news/` |
| 빅카인즈 | `https://www.bigkinds.or.kr/v2/news/openApi.do` |
| 공공데이터포털 | `https://www.data.go.kr/api/...` |
| KOSIS | `https://kosis.kr/openapi/...` |
| 행안부 평가 | `https://www.mois.go.kr/...` |

### B. 샘플 출력 예시 (참고용)

```markdown
## 1장. 현황 진단

성남시의 청년(19~39세) 인구는 약 31만 명으로, 시 전체 인구의 32.4%를
차지합니다 [출처: 통계청 KOSIS, 2025년 12월, chunk-1247].
최근 3년간 청년 인구는 연평균 약 1.8% 감소하고 있으며, 특히 25~34세
구간의 유출이 두드러집니다 [출처: 성남시 인구통계 백서, 2025, chunk-3401].

인접 지자체와 비교하면, 용인시는 동기간 0.5% 증가, 화성시는 2.1% 증가한
반면 성남시는 감소 추세입니다 [출처: 경기도 시군 인구동향, 2026-02, chunk-2890].

[추정] 이러한 추세가 지속될 경우 5년 내 청년 인구 5만 명 추가 감소가
예상됩니다. **[추가 확인 필요]** — 본 추정은 단순 외삽이며, 실무 분석이
필요합니다.
```

### C. 용어집

| 용어 | 정의 |
|---|---|
| RAG | Retrieval-Augmented Generation. 외부 자료 검색 후 LLM 생성 |
| SSE | Server-Sent Events. 서버 → 클라이언트 단방향 스트리밍 |
| HNSW | Hierarchical Navigable Small World. Vector DB 인덱스 알고리즘 |
| Top-k | 검색 결과 상위 k개 청크 |
| 환각 (Hallucination) | LLM이 사실이 아닌 정보를 생성하는 현상 |
| Pre-flight | 데모 사전 시뮬레이션 |
| 화이트리스트 | 사전 검증되어 안전이 확인된 주제 목록 |

### D. 참고 자료

- Upstage Solar API 문서: `https://console.upstage.ai/docs/solar`
- Upstage Document AI 문서: `https://console.upstage.ai/docs/document-ai`
- 행안부 디지털정부 평가 자료: 공식 보고서
- 빅카인즈 API 가이드: `https://www.bigkinds.or.kr/v2/openApi/intro.do`

### E. 운영 모니터링 KPI

| 지표 | 목표값 | 측정 방법 |
|---|---|---|
| 환각률 | < 0.5% | 검증 레이어 issue 비율 |
| 출처 매칭률 | > 99% | 자동 매칭 검사 |
| 평균 응답 시간 | < 5분 | E2E 측정 |
| p99 응답 시간 | < 6분 | E2E 측정 |
| Solar API 에러율 | < 1% | API 호출 로그 |
| 데모 성공률 | > 99% | 운영 로그 |

---

**문서 끝**

본 스펙에 대한 질문/이슈는 `손해인 (교육부문 대표)` 또는 엔지니어링 PM에게 문의.
