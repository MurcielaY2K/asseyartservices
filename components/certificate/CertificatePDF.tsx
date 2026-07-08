"use client";

import {
  Circle,
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { BRAND, publicDomain } from "@/lib/brand.config";
import { curvedText } from "@/lib/seal-geometry";
import { formatDate } from "@/lib/format";
import {
  CERTIFICATE_STATEMENT,
  certificateRows,
  type CertificateData,
} from "./Certificate";
import { shortId } from "@/components/Seal";

/**
 * The A4 certificate document. Keep in step with Certificate.tsx — this is
 * the same layout expressed in @react-pdf/renderer primitives, with all
 * text vector and fonts embedded.
 */

let fontsRegistered = false;

/** Register fonts once. `base` is an origin in the browser or a file:// stem in Node. */
export function registerCertificateFonts(base: string): void {
  if (fontsRegistered) return;
  fontsRegistered = true;
  Font.register({
    family: "IBM Plex Mono",
    fonts: [
      { src: `${base}/fonts/IBMPlexMono-Regular.ttf`, fontWeight: 400 },
      { src: `${base}/fonts/IBMPlexMono-Medium.ttf`, fontWeight: 500 },
      { src: `${base}/fonts/IBMPlexMono-SemiBold.ttf`, fontWeight: 600 },
    ],
  });
  Font.register({
    family: "Archivo Expanded",
    fonts: [{ src: `${base}/fonts/ArchivoExpanded-ExtraBold.ttf`, fontWeight: 800 }],
  });
  Font.registerHyphenationCallback((word) => [word]);
}

export function certificateFileName(data: CertificateData): string {
  const clean = (s: string) => s.replace(/[/\\:*?"<>|]/g, "").trim();
  return `Certificate of Authenticity — ${clean(data.payload.artist)} — ${clean(
    data.payload.title,
  )} — ${data.id}.pdf`;
}

const C = BRAND.colors;

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#ffffff",
    color: C.ink,
    fontFamily: "IBM Plex Mono",
    padding: 42,
    fontSize: 9,
  },
  eyebrow: {
    fontFamily: "IBM Plex Mono",
    fontSize: 8,
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: C.ink,
    paddingBottom: 10,
  },
  plate: {
    marginTop: 16,
    flexGrow: 1,
    borderWidth: 0.75,
    borderColor: C.hairline,
    backgroundColor: C.paper,
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    minHeight: 200,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderBottomWidth: 0.75,
    borderBottomColor: C.hairline,
    paddingVertical: 5,
  },
  label: { width: "30%", color: C.graphite },
  sig: { width: "47%" },
});

function PdfSeal({ id, year, size }: { id: string; year: string; size: number }) {
  const top = curvedText(BRAND.name, 60, 60, 45, "top", 9);
  const bottom = curvedText(year, 60, 60, 45, "bottom", 9);
  return (
    <Svg viewBox="0 0 120 120" width={size} height={size}>
      <Circle cx={60} cy={60} r={58} stroke={C.ink} strokeWidth={1.5} fill="none" />
      <Circle cx={60} cy={60} r={54} stroke={C.ink} strokeWidth={1.5} fill="none" />
      <Circle cx={60} cy={60} r={33} stroke={C.ink} strokeWidth={1} fill="none" />
      {[...top, ...bottom].map((c, i) => (
        <Text
          key={i}
          x={c.x}
          y={c.y}
          transform={`rotate(${c.rotate}, ${c.x}, ${c.y})`}
          textAnchor="middle"
          fill={C.ink}
          style={{ fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 10 }}
        >
          {c.char}
        </Text>
      ))}
      <Text
        x={60}
        y={63.5}
        textAnchor="middle"
        fill={C.ink}
        style={{ fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 9 }}
      >
        {shortId(id)}
      </Text>
    </Svg>
  );
}

export function CertificatePDF({ data }: { data: CertificateData }) {
  const { id, payload, statement, dimensionsIn, imageUrl, qrDataUrl } = data;
  const domain = publicDomain();
  const issueYear = payload.date_of_issue.slice(0, 4);

  return (
    <Document
      title={`Certificate of Authenticity — ${payload.artist} — ${payload.title}`}
      author={BRAND.name}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { fontWeight: 500 }]}>
            Certificate of Authenticity
          </Text>
          <Text
            style={{ fontFamily: "Archivo Expanded", fontWeight: 800, fontSize: 11 }}
          >
            {BRAND.name}
          </Text>
        </View>

        <View style={styles.plate}>
          {imageUrl ? (
            <Image
              src={imageUrl}
              style={{
                maxWidth: "100%",
                maxHeight: 250,
                objectFit: "contain",
              }}
            />
          ) : (
            <Text style={[styles.eyebrow, { color: C.graphite }]}>
              No image on file
            </Text>
          )}
        </View>

        <View style={{ marginTop: 16, borderTopWidth: 0.75, borderTopColor: C.hairline }}>
          {certificateRows(payload, dimensionsIn).map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={[styles.eyebrow, styles.label]}>{label}</Text>
              {label === "Artist" ? (
                <Text
                  style={{
                    fontFamily: "Archivo Expanded",
                    fontWeight: 800,
                    fontSize: 15,
                  }}
                >
                  {value}
                </Text>
              ) : (
                <Text style={{ fontSize: 9 }}>{value}</Text>
              )}
            </View>
          ))}
        </View>

        <Text style={{ marginTop: 14, fontSize: 8.5, lineHeight: 1.6 }}>
          {CERTIFICATE_STATEMENT}
          {statement ? ` ${statement}` : ""}
        </Text>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginTop: "auto",
            paddingTop: 24,
          }}
        >
          {["Artist signature", "Registrar"].map((who) => (
            <View key={who} style={styles.sig}>
              <View style={{ height: 26, borderBottomWidth: 1, borderBottomColor: C.ink }} />
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  marginTop: 4,
                }}
              >
                <Text style={[styles.eyebrow, { color: C.graphite }]}>{who}</Text>
                <Text style={[styles.eyebrow, { color: C.graphite }]}>Date</Text>
              </View>
            </View>
          ))}
        </View>

        <View
          style={{
            marginTop: 18,
            borderTopWidth: 1,
            borderTopColor: C.ink,
            paddingTop: 14,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <PdfSeal id={id} year={issueYear} size={56} />
            <Text style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1 }}>
              {id}
            </Text>
            {qrDataUrl ? (
              <Image src={qrDataUrl} style={{ width: 56, height: 56 }} />
            ) : (
              <View style={{ width: 56, height: 56 }} />
            )}
          </View>
          <Text
            style={{
              marginTop: 8,
              textAlign: "center",
              fontSize: 7,
              letterSpacing: 0.5,
              color: C.graphite,
            }}
          >
            Verify this certificate at {domain}/v/{id}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
