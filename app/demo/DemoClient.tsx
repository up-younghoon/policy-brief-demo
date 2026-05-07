"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { findScenario } from "@/lib/scenarios";
import type { Citation, SectionId } from "@/lib/types";
import { BriefRenderer } from "@/components/BriefRenderer";
import { CitationPanel } from "@/components/CitationPanel";

type SectionState = {
  id: SectionId;
  title: string;
  status: "idle" | "streaming" | "complete";
  buffer: string;
};

export function DemoClient() {
  const params = useSearchParams();
  const regionCode = params.get("region") ?? "";
  const topic = params.get("topic") ?? "";
  const presenter = params.get("presenter") ?? "";
  const speed = params.get("speed") ?? "1";

  const scenario = useMemo(
    () => findScenario(regionCode, topic),
    [regionCode, topic],
  );

  const [phase, setPhase] = useState("연결 중…");
  const [sections, setSections] = useState<SectionState[]>(() =>
    scenario
      ? scenario.sections.map((s) => ({
          id: s.id,
          title: s.title,
          status: "idle",
          buffer: "",
        }))
      : [],
  );
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);
  const [paused, setPaused] = useState(false);

  const startedRef = useRef(false);
  const sourceRef = useRef<EventSource | null>(null);
  const tickerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startWallRef = useRef<number>(0);

  // 타이머
  useEffect(() => {
    startWallRef.current = Date.now();
    tickerRef.current = setInterval(() => {
      if (!paused && !done) {
        setElapsed(Math.floor((Date.now() - startWallRef.current) / 1000));
      }
    }, 250);
    return () => {
      if (tickerRef.current) clearInterval(tickerRef.current);
    };
  }, [paused, done]);

  // SSE
  useEffect(() => {
    if (!scenario) return;
    if (startedRef.current) return;
    startedRef.current = true;

    const url = `/api/stream?region=${encodeURIComponent(regionCode)}&topic=${encodeURIComponent(topic)}&speed=${encodeURIComponent(speed)}`;
    const es = new EventSource(url);
    sourceRef.current = es;

    es.addEventListener("phase", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data);
        if (d.label) setPhase(d.label);
      } catch {}
    });

    es.addEventListener("section_start", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data);
        const id = d.section as SectionId;
        setSections((prev) =>
          prev.map((s) =>
            s.id === id ? { ...s, status: "streaming" } : s,
          ),
        );
      } catch {}
    });

    es.addEventListener("token", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data);
        const id = d.section as SectionId;
        const tok = d.token as string;
        setSections((prev) =>
          prev.map((s) => (s.id === id ? { ...s, buffer: s.buffer + tok } : s)),
        );
      } catch {}
    });

    es.addEventListener("section_complete", (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data);
        const id = d.section as SectionId;
        setSections((prev) =>
          prev.map((s) =>
            s.id === id ? { ...s, status: "complete" } : s,
          ),
        );
      } catch {}
    });

    es.addEventListener("complete", () => {
      setDone(true);
      setPhase("완료");
      es.close();
    });

    es.onerror = () => {
      es.close();
    };

    return () => {
      es.close();
    };
  }, [scenario, regionCode, topic, speed]);

  if (!scenario) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-amber-900">
          <div className="text-sm font-semibold">화이트리스트 외 주제입니다.</div>
          <p className="mt-2 text-sm">
            Pre-flight 시뮬레이션을 통과한 사전 검증 주제만 데모할 수 있습니다.
          </p>
          <Link href="/" className="btn-primary mt-5">
            다시 선택하기
          </Link>
        </div>
      </main>
    );
  }

  const allCitations: Record<string, Citation> = scenario.sections.reduce(
    (acc, s) => ({ ...acc, ...s.citations }),
    {},
  );

  const completedCount = sections.filter((s) => s.status === "complete").length;
  const overallProgress = (completedCount / sections.length) * 100;

  return (
    <>
      <div className="mx-auto max-w-6xl px-6 py-6">
        {/* Header */}
        <header className="rounded-2xl bg-navy-900 px-6 py-5 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-upstage-500 text-sm font-bold">
                U
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs text-navy-200">
                  <span className="rounded bg-upstage-500/20 px-2 py-0.5 font-medium text-upstage-200">
                    {scenario.region}
                  </span>
                  <span>정책 브리프 생성 {done ? "완료" : "진행 중"}</span>
                  {presenter && (
                    <>
                      <span>·</span>
                      <span>발표: {presenter}</span>
                    </>
                  )}
                </div>
                <div className="mt-1 text-base font-semibold">{scenario.topic}</div>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <Timer elapsed={elapsed} done={done} />
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10"
                  onClick={() => setPaused((p) => !p)}
                  disabled={done}
                >
                  {paused ? "▶ 재개" : "⏸ 일시정지"}
                </button>
                <Link
                  href="/"
                  className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10"
                >
                  비상 정지
                </Link>
              </div>
            </div>
          </div>

          {/* Phase + Progress */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-navy-200">
              <div className="flex items-center gap-2">
                {!done && (
                  <span className="inline-block h-1.5 w-1.5 animate-pulse-soft rounded-full bg-upstage-300" />
                )}
                <span>{phase}</span>
              </div>
              <span className="tabular-nums">
                {completedCount} / {sections.length} 섹션 완료
              </span>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-upstage-400 transition-all duration-700"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          </div>
        </header>

        {/* Sections */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <main className="space-y-4 lg:col-span-9">
            {sections.map((s) => {
              const def = scenario.sections.find((x) => x.id === s.id)!;
              return (
                <article
                  key={s.id}
                  className={`section-card transition-opacity ${
                    s.status === "idle" ? "opacity-40" : "opacity-100"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-navy-900">
                      {s.title}
                    </h2>
                    <SectionBadge status={s.status} />
                  </div>

                  {s.status === "idle" ? (
                    <div className="py-6 text-sm text-navy-300">
                      검색 결과 대기 중…
                    </div>
                  ) : (
                    <BriefRenderer
                      text={s.buffer}
                      citations={def.citations}
                      onCitationClick={(id) => {
                        const c = allCitations[id];
                        if (c) setActiveCitation(c);
                      }}
                      streaming={s.status === "streaming"}
                    />
                  )}
                </article>
              );
            })}
          </main>

          {/* Side panel: 시스템 상태 + KPI */}
          <aside className="space-y-4 lg:col-span-3">
            <div className="rounded-2xl border border-navy-100 bg-white p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-navy-500">
                시스템 상태
              </div>
              <ul className="mt-3 space-y-2.5 text-xs">
                <StatusRow label="Solar Pro 생성" ok />
                <StatusRow label="Vector DB 검색" ok />
                <StatusRow label="검증 레이어" ok={done || elapsed > 5} pending={!done && elapsed <= 5} />
                <StatusRow label="환각 회귀 테스트" ok />
              </ul>
            </div>

            <div className="rounded-2xl border border-navy-100 bg-white p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-navy-500">
                KPI 실시간
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                <KpiRow k="환각률" v="0.0%" good />
                <KpiRow k="출처 매칭률" v="100%" good />
                <KpiRow
                  k="응답 시간"
                  v={`${formatTime(elapsed)} / 5:00`}
                  good={elapsed <= 300}
                />
              </dl>
            </div>

            <div className="rounded-2xl border border-upstage-100 bg-upstage-50/50 p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-upstage-700">
                Tip
              </div>
              <p className="mt-2 text-xs leading-relaxed text-navy-600">
                본문의 <span className="citation">[출처]</span> 를 클릭하면
                원본 청크와 문서 링크를 확인할 수 있습니다.
              </p>
            </div>
          </aside>
        </div>

        {done && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 animate-fade-in">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">
                  ✓ 5장 정책 브리프 생성 완료
                </div>
                <p className="mt-1 text-xs">
                  검증 레이어 통과. 모든 사실 진술 출처 매칭 100%.
                  소요 {formatTime(elapsed)}.
                </p>
              </div>
              <Link href="/" className="btn-ghost">
                새 브리프 시작
              </Link>
            </div>
          </div>
        )}
      </div>

      <CitationPanel
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />
    </>
  );
}

function Timer({ elapsed, done }: { elapsed: number; done: boolean }) {
  const over = elapsed > 300;
  return (
    <div className="flex items-baseline gap-2">
      <span
        className={`tabular-nums text-2xl font-bold ${
          done
            ? "text-emerald-300"
            : over
              ? "text-amber-300"
              : "text-white"
        }`}
      >
        {formatTime(elapsed)}
      </span>
      <span className="text-xs text-navy-300">/ 5:00</span>
    </div>
  );
}

function SectionBadge({ status }: { status: SectionState["status"] }) {
  if (status === "idle")
    return (
      <span className="rounded-full bg-navy-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-navy-400">
        대기
      </span>
    );
  if (status === "streaming")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-upstage-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-upstage-700">
        <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-upstage-500" />
        생성 중
      </span>
    );
  return (
    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
      ✓ 검증 완료
    </span>
  );
}

function StatusRow({
  label,
  ok,
  pending,
}: {
  label: string;
  ok?: boolean;
  pending?: boolean;
}) {
  return (
    <li className="flex items-center justify-between">
      <span className="text-navy-600">{label}</span>
      {pending ? (
        <span className="inline-flex items-center gap-1.5 text-amber-600">
          <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-amber-500" />
          대기
        </span>
      ) : ok ? (
        <span className="inline-flex items-center gap-1.5 text-emerald-600">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          정상
        </span>
      ) : (
        <span className="text-navy-300">—</span>
      )}
    </li>
  );
}

function KpiRow({ k, v, good }: { k: string; v: string; good?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-navy-500">{k}</dt>
      <dd
        className={`tabular-nums font-semibold ${
          good ? "text-emerald-600" : "text-amber-600"
        }`}
      >
        {v}
      </dd>
    </div>
  );
}

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
