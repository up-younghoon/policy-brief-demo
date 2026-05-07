export type SectionId = "status" | "opinion" | "cases" | "options" | "budget";

export interface Citation {
  id: string;
  source: string;
  date: string;
  page?: number;
  url?: string;
  quote: string;
}

export interface SectionContent {
  id: SectionId;
  title: string;
  /** 마크다운 본문. [[c:chunk-12345]] 형식 토큰이 인용으로 렌더링됨. */
  markdown: string;
  citations: Record<string, Citation>;
  /** 시뮬레이션 스트림 시작 (초) */
  startAt: number;
  /** 시뮬레이션 스트림 종료 (초) */
  endAt: number;
}

export interface BriefScenario {
  region: string;
  regionCode: string;
  topic: string;
  /** 사회자 narration 동기화용 phase 안내 */
  phases: { atSec: number; label: string }[];
  totalDurationSec: number;
  sections: SectionContent[];
}

export interface SSEEvent {
  type:
    | "phase"
    | "section_start"
    | "token"
    | "section_complete"
    | "warning"
    | "complete";
  section?: SectionId;
  data?: Record<string, unknown>;
}
