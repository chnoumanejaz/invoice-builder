"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { InvoiceView, PartyView } from "@/lib/invoice-view";
import { CHART_ICON, THEME } from "./theme";

const pt = (value: number) => `${value}pt`;
const PX_PER_PT = 96 / 72;
const { size } = THEME;

const small: CSSProperties = { fontSize: pt(size.small), color: THEME.muted };
const number: CSSProperties = { textAlign: "right", paddingRight: pt(6), flexShrink: 0 };
const last: CSSProperties = { ...number, paddingRight: pt(3) };
const product: CSSProperties = { flex: 1, minWidth: 0, padding: `0 ${pt(3)}` };

/** On-screen twin of InvoicePdf: a full-size page scaled to the space it has. */
export function InvoicePreview({ view }: { view: InvoiceView }) {
  const frame = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  const pageWidth = THEME.pageWidth[view.paper];

  useLayoutEffect(() => {
    const measure = () => {
      if (!frame.current || !page.current) return;
      const scale = Math.min(1, frame.current.clientWidth / (pageWidth * PX_PER_PT));
      const height = page.current.offsetHeight * scale;
      setFit((old) => (old.scale === scale && old.height === height ? old : { scale, height }));
    };
    const observer = new ResizeObserver(measure);
    if (frame.current) observer.observe(frame.current);
    if (page.current) observer.observe(page.current);
    measure();
    return () => observer.disconnect();
  }, [pageWidth]);

  const band: CSSProperties = { backgroundColor: view.accent, color: view.accentText };
  const { columns } = view;

  return (
    <div
      ref={frame}
      role="region"
      aria-label="Invoice preview"
      className="overflow-hidden rounded-sm shadow-float"
      style={{ height: fit.height || undefined }}
    >
      <div
        ref={page}
        className="bg-white"
        style={{
          width: pt(pageWidth),
          minHeight: pt(THEME.pageHeight[view.paper]),
          padding: `${pt(24)} ${pt(THEME.margin)} ${pt(40)}`,
          transform: `scale(${fit.scale})`,
          transformOrigin: "top left",
          fontFamily: "var(--font-lato), sans-serif",
          fontSize: pt(size.body),
          lineHeight: 1.2,
          color: THEME.text,
          overflowWrap: "anywhere",
        }}
      >
        <div className="flex items-center justify-between" style={{ gap: pt(20) }}>
          <div className="min-w-0 flex-1">
            {view.logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- inline data URL
              <img
                src={view.logo}
                alt={view.senderName}
                style={{
                  maxWidth: pt(THEME.logo.maxWidth),
                  maxHeight: pt(THEME.logo.maxHeight),
                }}
              />
            ) : (
              <div style={{ fontSize: pt(size.sender) }}>{view.senderName}</div>
            )}
          </div>
          <div className="text-right" style={{ maxWidth: pt(340) }}>
            <div style={{ fontSize: pt(size.heading), lineHeight: 1.25 }}>{view.heading}</div>
            <div style={{ ...small, marginTop: pt(5) }}>{view.issued}</div>
            <div style={{ ...small, marginTop: pt(5) }}>{view.due}</div>
          </div>
        </div>

        <div className="flex" style={{ marginTop: pt(30), minHeight: pt(74) }}>
          <Party title="From" party={view.from} />
          <Party title="To" party={view.to} />
        </div>

        <div style={{ marginTop: pt(32) }}>
          <div
            className="flex items-center font-extrabold"
            style={{
              ...band,
              minHeight: pt(38.5),
              fontSize: pt(size.small),
              borderRadius: `${pt(3)} ${pt(3)} 0 0`,
            }}
          >
            <div style={product}>Product</div>
            <div style={{ ...number, width: pt(columns.quantity) }}>Quantity</div>
            <div style={{ ...number, width: pt(columns.unitPrice) }}>Unit Price</div>
            <div style={{ ...number, width: pt(columns.tax) }}>{view.taxLabel}</div>
            <div style={{ ...last, width: pt(columns.total) }}>Total</div>
          </div>
          {view.rows.map((row) => (
            <div
              key={row.id}
              className="flex items-center"
              style={{
                minHeight: pt(56),
                padding: `${pt(12)} 0`,
                borderBottom: `${pt(0.75)} solid ${THEME.rule}`,
              }}
            >
              <div style={product}>
                {row.name && <div className="font-extrabold">{row.name}</div>}
                {row.description && (
                  <div className="whitespace-pre-wrap" style={{ ...small, marginTop: pt(3) }}>
                    {row.description}
                  </div>
                )}
              </div>
              <div style={{ ...number, width: pt(columns.quantity) }}>{row.quantity}</div>
              <div style={{ ...number, width: pt(columns.unitPrice) }}>{row.unitPrice}</div>
              <div style={{ ...number, width: pt(columns.tax) }}>{row.tax}</div>
              <div style={{ ...last, width: pt(columns.total) }}>{row.total}</div>
            </div>
          ))}
        </div>

        <div className="ml-auto" style={{ width: pt(THEME.summaryWidth), marginTop: pt(13) }}>
          <div
            className="flex items-center justify-between"
            style={{
              ...band,
              height: pt(36.5),
              padding: `0 ${pt(6.5)}`,
              borderRadius: pt(3),
              marginBottom: pt(1),
            }}
          >
            <svg
              aria-hidden
              viewBox={CHART_ICON.viewBox}
              style={{ width: pt(CHART_ICON.width), height: pt(CHART_ICON.height) }}
            >
              {CHART_ICON.bars.map(([x, y, width, height], index) => (
                <rect key={index} {...{ x, y, width, height }} fill={view.accentText} />
              ))}
            </svg>
            <span className="font-extrabold" style={{ fontSize: pt(size.summaryTitle) }}>
              Invoice Summary
            </span>
          </div>
          {view.summary.map((row, index) => (
            <div
              key={index}
              className="flex justify-between"
              style={{ gap: pt(10), marginTop: pt(6) }}
            >
              <span>{row.label}</span>
              <span className="whitespace-nowrap">{row.value}</span>
            </div>
          ))}
        </div>

        {view.blocks.map((block) => (
          <div key={block.title} style={{ marginTop: pt(18) }}>
            <div className="font-extrabold">{block.title}</div>
            <div
              className="whitespace-pre-wrap"
              style={{ ...small, marginTop: pt(4), lineHeight: 1.4 }}
            >
              {block.body}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Party({ title, party }: { title: string; party: PartyView }) {
  return (
    <div style={{ width: "50%", paddingRight: pt(16) }}>
      <div className="font-extrabold">{title}</div>
      {party.lines.map((line, index) => (
        <div key={index} style={{ marginTop: pt(3) }}>
          {line}
        </div>
      ))}
      {party.details.map((line, index) => (
        <div key={index} style={{ marginTop: pt(6) }}>
          {line}
        </div>
      ))}
    </div>
  );
}
