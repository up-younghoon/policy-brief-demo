"use client";

import type { Citation } from "@/lib/types";

interface Props {
  citation: Citation | null;
  onClose: () => void;
}

export function CitationPanel({ citation, onClose }: Props) {
  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-30 bg-navy-950/30 transition-opacity ${
          citation ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />
      {/* Panel */}
      <aside
        className={`fixed inset-y-0 right-0 z-40 w-full max-w-md transform border-l border-navy-100 bg-white shadow-2xl transition-transform duration-300 ${
          citation ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {citation && (
          <div className="flex h-full flex-col">
            <header className="flex items-center justify-between border-b border-navy-100 px-6 py-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-upstage-600">
                  출처 원문
                </div>
                <div className="mt-0.5 text-xs text-navy-400">
                  chunk-{citation.id}
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-md p-1.5 text-navy-400 hover:bg-navy-50 hover:text-navy-700"
                aria-label="닫기"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-5 w-5"
                >
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="text-sm font-semibold text-navy-900">
                {citation.source}
              </div>
              <div className="mt-1 flex flex-wrap gap-2 text-xs text-navy-500">
                <span>{citation.date}</span>
                {citation.page !== undefined && (
                  <>
                    <span>·</span>
                    <span>p.{citation.page}</span>
                  </>
                )}
              </div>

              <div className="mt-5 rounded-xl bg-upstage-50 p-4 text-[14px] leading-relaxed text-navy-800">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-upstage-600">
                  인용된 청크
                </div>
                {citation.quote}
              </div>

              {citation.url && (
                <a
                  href={citation.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-upstage-600 hover:text-upstage-700"
                >
                  원본 문서 열기
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                  >
                    <path
                      fillRule="evenodd"
                      d="M4.25 5.5a.75.75 0 00-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 00.75-.75v-4a.75.75 0 011.5 0v4A2.25 2.25 0 0112.75 17h-8.5A2.25 2.25 0 012 14.75v-8.5A2.25 2.25 0 014.25 4h5a.75.75 0 010 1.5h-5z"
                      clipRule="evenodd"
                    />
                    <path
                      fillRule="evenodd"
                      d="M6.194 12.753a.75.75 0 001.06.053L16.5 4.44v2.81a.75.75 0 001.5 0v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 000 1.5h2.553l-9.056 8.194a.75.75 0 00-.053 1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </a>
              )}
            </div>

            <footer className="border-t border-navy-100 px-6 py-3 text-xs text-navy-400">
              Solar Embedding · cosine 유사도 매칭
            </footer>
          </div>
        )}
      </aside>
    </>
  );
}
