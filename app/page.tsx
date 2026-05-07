"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SCENARIOS } from "@/lib/scenarios";

export default function HomePage() {
  const [regionCode, setRegionCode] = useState(SCENARIOS[0].regionCode);
  const [topic, setTopic] = useState(SCENARIOS[0].topic);
  const [presenter, setPresenter] = useState("");

  const regions = useMemo(
    () =>
      Array.from(
        new Map(
          SCENARIOS.map((s) => [s.regionCode, { code: s.regionCode, name: s.region }]),
        ).values(),
      ),
    [],
  );

  const whitelist = SCENARIOS.filter((s) => s.regionCode === regionCode).map(
    (s) => s.topic,
  );

  // region 변경 시 topic 자동 보정
  if (!whitelist.includes(topic) && whitelist.length > 0) {
    setTimeout(() => setTopic(whitelist[0]), 0);
  }

  const href = `/demo?region=${encodeURIComponent(regionCode)}&topic=${encodeURIComponent(topic)}&presenter=${encodeURIComponent(presenter)}`;

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-10">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-upstage-500 text-sm font-bold text-white">
            U
          </div>
          <div className="text-sm font-semibold text-navy-900">
            Upstage AX Academy
          </div>
        </div>
        <nav className="flex items-center gap-4 text-xs text-navy-500">
          <span>Solar Pro · Document AI</span>
          <span className="h-3 w-px bg-navy-200" />
          <span>Live Demo v1.0</span>
        </nav>
      </header>

      {/* Hero */}
      <section className="mt-14">
        <div className="inline-flex items-center gap-2 rounded-full border border-upstage-200 bg-upstage-50 px-3 py-1 text-xs font-medium text-upstage-700">
          <span className="h-1.5 w-1.5 rounded-full bg-upstage-500" />
          5분 정책 브리프 챌린지
        </div>
        <h1 className="mt-5 text-4xl font-bold leading-tight text-navy-900 sm:text-5xl">
          정책 주제 한 줄.
          <br />
          <span className="text-upstage-500">5분 안에 5장 브리프.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-navy-600">
          Solar Pro와 Document AI가 지자체의 의회 회의록·통계·뉴스를 RAG로 검색해
          출처 100% 매칭이 가능한 정책 브리프 초안을 실시간 생성합니다.
        </p>
      </section>

      {/* Form */}
      <section className="mt-12 rounded-3xl border border-navy-100 bg-white p-8 shadow-[0_2px_12px_rgba(26,33,56,0.04)]">
        <h2 className="text-lg font-semibold text-navy-900">데모 시작</h2>
        <p className="mt-1 text-sm text-navy-500">
          사전 검증(Pre-flight) 통과한 화이트리스트 주제만 노출됩니다.
        </p>

        <div className="mt-7 space-y-6">
          {/* Region */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-navy-500">
              지자체
            </label>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {regions.map((r) => (
                <button
                  key={r.code}
                  onClick={() => setRegionCode(r.code)}
                  className={`chip ${regionCode === r.code ? "chip-active" : ""}`}
                >
                  {r.name}
                </button>
              ))}
            </div>
          </div>

          {/* Topic */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-navy-500">
              정책 주제 (화이트리스트)
            </label>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {whitelist.map((t) => (
                <button
                  key={t}
                  onClick={() => setTopic(t)}
                  className={`chip ${topic === t ? "chip-active" : ""}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Presenter */}
          <div>
            <label
              htmlFor="presenter"
              className="text-xs font-semibold uppercase tracking-wider text-navy-500"
            >
              발표자명 (선택)
            </label>
            <input
              id="presenter"
              type="text"
              value={presenter}
              onChange={(e) => setPresenter(e.target.value)}
              placeholder="예) 홍길동 부시장"
              className="mt-2.5 block w-full max-w-sm rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-navy-300 focus:border-upstage-500 focus:outline-none focus:ring-2 focus:ring-upstage-100"
            />
          </div>

          <div className="flex items-center justify-between border-t border-navy-100 pt-6">
            <div className="text-xs text-navy-500">
              평균 응답 시간 <span className="font-semibold text-navy-700">~5분</span>
              {" · "}
              환각률 <span className="font-semibold text-navy-700">&lt; 0.5%</span>
            </div>
            <Link href={href} className="btn-primary">
              브리프 생성 시작
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            t: "출처 100% 추적",
            d: "모든 사실 진술마다 의회록·통계·뉴스 원본 인용",
          },
          {
            t: "다중 환각 방어선",
            d: "프롬프트 강제 + 검증 LLM + Pre-flight 시뮬레이션",
          },
          {
            t: "데이터 주권 준수",
            d: "AWS Seoul, Solar 자체 스택, 외부 API 호출 차단",
          },
        ].map((f) => (
          <div
            key={f.t}
            className="rounded-2xl border border-navy-100 bg-white p-5"
          >
            <div className="text-sm font-semibold text-navy-900">{f.t}</div>
            <div className="mt-1.5 text-xs leading-relaxed text-navy-500">
              {f.d}
            </div>
          </div>
        ))}
      </section>

      <footer className="mt-auto pt-12 text-center text-xs text-navy-400">
        © Upstage AX Academy · Live Demo Spec v1.0
      </footer>
    </main>
  );
}
