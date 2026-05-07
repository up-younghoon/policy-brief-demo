"use client";

import type { Citation } from "@/lib/types";
import { Fragment } from "react";

interface Props {
  text: string;
  citations: Record<string, Citation>;
  onCitationClick: (id: string) => void;
  /** 마지막 토큰 옆에 깜빡이는 커서 표시 */
  streaming?: boolean;
}

/**
 * 가벼운 마크다운 → JSX 렌더러.
 * 지원: H2(##), bold(**), blockquote(>), 리스트(-, 1.), 인용 토큰 [[c:id]]
 */
export function BriefRenderer({ text, citations, onCitationClick, streaming }: Props) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let listBuffer: { kind: "ul" | "ol"; items: string[] } | null = null;

  const flushList = () => {
    if (!listBuffer) return;
    const Tag = listBuffer.kind === "ul" ? "ul" : "ol";
    blocks.push(
      <Tag
        key={`list-${blocks.length}`}
        className={`my-2 space-y-1.5 pl-5 text-[15px] leading-relaxed text-navy-800 ${
          listBuffer.kind === "ul" ? "list-disc marker:text-navy-300" : "list-decimal marker:text-navy-400"
        }`}
      >
        {listBuffer.items.map((item, i) => (
          <li key={i}>{renderInline(item, citations, onCitationClick)}</li>
        ))}
      </Tag>,
    );
    listBuffer = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === "") {
      flushList();
      continue;
    }

    // H2
    if (trimmed.startsWith("## ")) {
      flushList();
      blocks.push(
        <h3
          key={`h-${i}`}
          className="mt-6 text-base font-bold text-navy-900 first:mt-0"
        >
          {renderInline(trimmed.slice(3), citations, onCitationClick)}
        </h3>,
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      flushList();
      const content = trimmed.replace(/^>+\s?/, "");
      const isWarning = content.includes("[추가 확인 필요]") || content.includes("※");
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className={
            isWarning
              ? "warn-box my-3"
              : "my-3 border-l-2 border-upstage-300 bg-upstage-50/50 px-4 py-3 text-[14px] italic text-navy-700"
          }
        >
          {renderInline(content, citations, onCitationClick)}
        </blockquote>,
      );
      continue;
    }

    // List
    const ulMatch = trimmed.match(/^-\s+(.*)/);
    const olMatch = trimmed.match(/^\d+\.\s+(.*)/);
    if (ulMatch) {
      if (!listBuffer || listBuffer.kind !== "ul")
        listBuffer = { kind: "ul", items: [] };
      listBuffer.items.push(ulMatch[1]);
      continue;
    }
    if (olMatch) {
      if (!listBuffer || listBuffer.kind !== "ol")
        listBuffer = { kind: "ol", items: [] };
      listBuffer.items.push(olMatch[1]);
      continue;
    }

    // Paragraph
    flushList();
    blocks.push(
      <p
        key={`p-${i}`}
        className="my-2 text-[15px] leading-relaxed text-navy-800"
      >
        {renderInline(trimmed, citations, onCitationClick)}
      </p>,
    );
  }
  flushList();

  return (
    <div className={streaming ? "streaming-cursor" : ""}>{blocks}</div>
  );
}

function renderInline(
  text: string,
  citations: Record<string, Citation>,
  onCitationClick: (id: string) => void,
): React.ReactNode {
  // 1) 인용 토큰 [[c:id]] 추출
  const parts: React.ReactNode[] = [];
  const regex = /\[\[c:([^\]]+)\]\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = regex.exec(text))) {
    if (m.index > last) {
      parts.push(<Fragment key={key++}>{renderBold(text.slice(last, m.index))}</Fragment>);
    }
    const id = m[1];
    const c = citations[id];
    parts.push(
      <button
        key={key++}
        onClick={() => onCitationClick(id)}
        className="citation"
        title={c ? `${c.source} (${c.date})` : id}
      >
        [출처]
      </button>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) {
    parts.push(<Fragment key={key++}>{renderBold(text.slice(last))}</Fragment>);
  }
  return parts;
}

function renderBold(text: string): React.ReactNode {
  // **bold** + [추가 확인 필요] 처리
  const out: React.ReactNode[] = [];
  let key = 0;

  // 먼저 [추가 확인 필요] 마커
  const reviewSplit = text.split(/(\[추가 확인 필요\])/g);
  for (const seg of reviewSplit) {
    if (seg === "[추가 확인 필요]") {
      out.push(
        <span key={key++} className="needs-review">
          [추가 확인 필요]
        </span>,
      );
      continue;
    }
    // bold 처리
    const boldSplit = seg.split(/(\*\*[^*]+\*\*)/g);
    for (const b of boldSplit) {
      if (b.startsWith("**") && b.endsWith("**")) {
        out.push(
          <strong key={key++} className="font-semibold text-navy-900">
            {b.slice(2, -2)}
          </strong>,
        );
      } else {
        out.push(<Fragment key={key++}>{b}</Fragment>);
      }
    }
  }
  return out;
}
