import { NextRequest } from "next/server";
import { findScenario } from "@/lib/scenarios";
import type { SSEEvent } from "@/lib/types";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * SSE Mock — Spec §4.6 출력 스트리밍 형식을 그대로 따름.
 * 실제 Solar Pro 5개 섹션 병렬 호출 + 검증 레이어 흐름을
 * Pre-flight 검증된 화이트리스트 출력으로 시뮬레이션한다.
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const regionCode = url.searchParams.get("region") ?? "";
  const topic = url.searchParams.get("topic") ?? "";
  const speedParam = url.searchParams.get("speed") ?? "1";
  const speed = Math.max(0.25, Math.min(20, Number(speedParam) || 1));

  const scenario = findScenario(regionCode, topic);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: SSEEvent) => {
        const payload = `event: ${event.type}\ndata: ${JSON.stringify({
          section: event.section,
          ...event.data,
        })}\n\n`;
        controller.enqueue(encoder.encode(payload));
      };

      if (!scenario) {
        send({
          type: "warning",
          data: {
            issue: "TOPIC_NOT_IN_WHITELIST",
            message: "사전 검증된 주제가 아닙니다. 화이트리스트를 확인하세요.",
          },
        });
        controller.close();
        return;
      }

      // 섹션별 토큰화 (한국어 자연스러운 분할: 어절+조사 단위)
      const sectionStates = scenario.sections.map((section) => {
        const tokens = tokenize(section.markdown);
        return {
          section,
          tokens,
          emitted: 0,
          started: false,
          completed: false,
        };
      });

      const startWall = Date.now();
      const totalRealMs = (scenario.totalDurationSec / speed) * 1000;
      let phaseIdx = 0;

      // 25fps 정도로 진행
      const tickMs = 40;

      while (true) {
        const elapsedMs = Date.now() - startWall;
        const elapsedScenarioSec = (elapsedMs / 1000) * speed;

        // phase 안내
        while (
          phaseIdx < scenario.phases.length &&
          scenario.phases[phaseIdx].atSec <= elapsedScenarioSec
        ) {
          send({
            type: "phase",
            data: { label: scenario.phases[phaseIdx].label },
          });
          phaseIdx++;
        }

        // 섹션별 진행
        for (const st of sectionStates) {
          const { section } = st;
          if (elapsedScenarioSec < section.startAt) continue;

          if (!st.started) {
            st.started = true;
            send({
              type: "section_start",
              section: section.id,
              data: { title: section.title },
            });
          }

          if (st.completed) continue;

          // 진행률 계산 (시간 비율로 토큰 emit)
          const sectionElapsed = elapsedScenarioSec - section.startAt;
          const sectionDuration = section.endAt - section.startAt;
          const progress = Math.min(1, sectionElapsed / sectionDuration);
          const targetEmitted = Math.floor(progress * st.tokens.length);

          while (st.emitted < targetEmitted) {
            send({
              type: "token",
              section: section.id,
              data: { token: st.tokens[st.emitted] },
            });
            st.emitted++;
          }

          if (progress >= 1 && st.emitted >= st.tokens.length) {
            // 남은 토큰 모두 emit (안전망)
            while (st.emitted < st.tokens.length) {
              send({
                type: "token",
                section: section.id,
                data: { token: st.tokens[st.emitted] },
              });
              st.emitted++;
            }
            st.completed = true;
            send({
              type: "section_complete",
              section: section.id,
              data: { verification: "safe" },
            });
          }
        }

        const allDone = sectionStates.every((s) => s.completed);
        if (allDone || elapsedMs > totalRealMs + 2000) {
          send({
            type: "complete",
            data: {
              total_time_sec: Math.round(elapsedMs / 1000),
              all_safe: true,
            },
          });
          controller.close();
          return;
        }

        await sleep(tickMs);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * 한국어 친화적 토큰화 — 공백 기준 어절 + 짧은 토큰은 묶음.
 * 마크다운 구두점/줄바꿈은 단독 토큰으로 분리하여 자연스러운 타자감.
 */
function tokenize(text: string): string[] {
  const out: string[] = [];
  // 줄바꿈은 보존하면서 단어 단위로 잘게 분할
  const lines = text.split(/(\n)/);
  for (const line of lines) {
    if (line === "\n") {
      out.push("\n");
      continue;
    }
    const words = line.split(/(\s+)/);
    for (const w of words) {
      if (!w) continue;
      if (w.length <= 6) {
        out.push(w);
      } else {
        // 6글자 이상은 2~3개 청크로 자연스럽게 분할
        for (let i = 0; i < w.length; i += 3) {
          out.push(w.slice(i, i + 3));
        }
      }
    }
  }
  return out;
}
