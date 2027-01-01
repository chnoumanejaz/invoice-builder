import {
  Document,
  Font,
  Image,
  Page,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import type { InvoiceView, PartyView } from "@/lib/invoice-view";
import { CHART_ICON, THEME } from "./theme";

Font.register({
  family: "Lato",
  fonts: [
    { src: "/fonts/lato-normal.woff", fontWeight: 400 },
    { src: "/fonts/lato-heavy.woff", fontWeight: 800 },
  ],
});

const LONG_WORD = /.{1,16}?[@./_-]+|.{1,16}/gu;

// Words wrap whole and are never hyphenated. Only ones too long for a column
// (emails, links) may break, without adding a hyphen that would change them.
Font.registerHyphenationCallback((word) =>
  word.length < 28
    ? [word]
    : (word.match(LONG_WORD) ?? [word]).map((string) => ({ string, hyphen: null })),
);

const { size } = THEME;
// Rows taller than this may split across pages instead of overflowing one.
const LONG_ROW_LENGTH = 1500;

const s = StyleSheet.create({
  page: {
    paddingTop: 24,
    paddingHorizontal: THEME.margin,
    paddingBottom: 40,
    fontFamily: "Lato",
    fontSize: size.body,
    color: THEME.text,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 20 },
  brand: { flex: 1 },
  logo: {
    maxWidth: THEME.logo.maxWidth,
    maxHeight: THEME.logo.maxHeight,
    objectFit: "contain",
    objectPosition: "left",
    alignSelf: "flex-start",
  },
  senderName: { fontSize: size.sender },
  title: { alignItems: "flex-end", maxWidth: 340 },
  heading: { fontSize: size.heading, lineHeight: 1.25, textAlign: "right" },
  meta: { fontSize: size.small, color: THEME.muted, marginTop: 5 },
  parties: { flexDirection: "row", marginTop: 30, minHeight: 74 },
  party: { width: "50%", paddingRight: 16 },
  partyLine: { marginTop: 3 },
  partyDetail: { marginTop: 6 },
  bold: { fontWeight: 800 },
  table: { marginTop: 32 },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 38.5,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    fontSize: size.small,
    fontWeight: 800,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingVertical: 12,
    borderBottomWidth: 0.75,
    borderBottomColor: THEME.rule,
  },
  product: { flex: 1, paddingHorizontal: 3 },
  number: { textAlign: "right", paddingRight: 6 },
  last: { textAlign: "right", paddingRight: 3 },
  description: { fontSize: size.small, color: THEME.muted, marginTop: 3 },
  summary: { width: THEME.summaryWidth, alignSelf: "flex-end", marginTop: 13 },
  summaryBand: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 36.5,
    paddingHorizontal: 6.5,
    borderRadius: 3,
    marginBottom: 1,
  },
  summaryTitle: { fontSize: size.summaryTitle, fontWeight: 800 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, marginTop: 6 },
  summaryLabel: { flex: 1 },
  block: { marginTop: 18 },
  blockBody: { fontSize: size.small, color: THEME.muted, marginTop: 4, lineHeight: 1.4 },
  pageNumber: {
    position: "absolute",
    bottom: 18,
    left: THEME.margin,
    right: THEME.margin,
    textAlign: "right",
    fontSize: 8.5,
    color: THEME.muted,
  },
});

function Party({ title, party }: { title: string; party: PartyView }) {
  return (
    <View style={s.party}>
      <Text style={s.bold}>{title}</Text>
      {party.lines.map((line, index) => (
        <Text key={index} style={s.partyLine}>
          {line}
        </Text>
      ))}
      {party.details.map((line, index) => (
        <Text key={index} style={s.partyDetail}>
          {line}
        </Text>
      ))}
    </View>
  );
}

function InvoicePdf({ view }: { view: InvoiceView }) {
  const band = { backgroundColor: view.accent, color: view.accentText };
  const { columns } = view;
  return (
    <Document title={view.heading} author={view.senderName} creator="Invoice Builder">
      <Page size={view.paper} style={s.page}>
        <View style={s.header}>
          <View style={s.brand}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, not an <img> */}
            {view.logo ? <Image src={view.logo} style={s.logo} /> : null}
            {view.logo ? null : <Text style={s.senderName}>{view.senderName}</Text>}
          </View>
          <View style={s.title}>
            <Text style={s.heading}>{view.heading}</Text>
            <Text style={s.meta}>{view.issued}</Text>
            <Text style={s.meta}>{view.due}</Text>
          </View>
        </View>

        <View style={s.parties}>
          <Party title="From" party={view.from} />
          <Party title="To" party={view.to} />
        </View>

        <View style={s.table}>
          <View style={[s.headRow, band]} fixed>
            <Text style={s.product}>Product</Text>
            <Text style={[s.number, { width: columns.quantity }]}>Quantity</Text>
            <Text style={[s.number, { width: columns.unitPrice }]}>Unit Price</Text>
            <Text style={[s.number, { width: columns.tax }]}>{view.taxLabel}</Text>
            <Text style={[s.last, { width: columns.total }]}>Total</Text>
          </View>
          {view.rows.map((row) => (
            <View key={row.id} style={s.row} wrap={row.description.length > LONG_ROW_LENGTH}>
              <View style={s.product}>
                {row.name ? <Text style={s.bold}>{row.name}</Text> : null}
                {row.description ? <Text style={s.description}>{row.description}</Text> : null}
              </View>
              <Text style={[s.number, { width: columns.quantity }]}>{row.quantity}</Text>
              <Text style={[s.number, { width: columns.unitPrice }]}>{row.unitPrice}</Text>
              <Text style={[s.number, { width: columns.tax }]}>{row.tax}</Text>
              <Text style={[s.last, { width: columns.total }]}>{row.total}</Text>
            </View>
          ))}
        </View>

        <View style={s.summary} wrap={false}>
          <View style={[s.summaryBand, band]}>
            <Svg
              width={CHART_ICON.width}
              height={CHART_ICON.height}
              viewBox={CHART_ICON.viewBox}
            >
              {CHART_ICON.bars.map(([x, y, width, height], index) => (
                <Rect key={index} {...{ x, y, width, height }} fill={view.accentText} />
              ))}
            </Svg>
            <Text style={s.summaryTitle}>Invoice Summary</Text>
          </View>
          {view.summary.map((row, index) => (
            <View key={index} style={s.summaryRow}>
              <Text style={s.summaryLabel}>{row.label}</Text>
              <Text>{row.value}</Text>
            </View>
          ))}
        </View>

        {view.blocks.map((block) => (
          <View key={block.title} style={s.block}>
            <Text style={s.bold} minPresenceAhead={30}>
              {block.title}
            </Text>
            <Text style={s.blockBody}>{block.body}</Text>
          </View>
        ))}

        <Text
          fixed
          style={s.pageNumber}
          render={({ pageNumber, totalPages }) =>
            totalPages > 1 ? `Page ${pageNumber} of ${totalPages}` : ""
          }
        />
      </Page>
    </Document>
  );
}

export function renderInvoicePdf(view: InvoiceView): Promise<Blob> {
  return pdf(<InvoicePdf view={view} />).toBlob();
}
