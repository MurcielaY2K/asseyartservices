"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { verifyUrl } from "@/lib/brand.config";
import { qrDataUrl } from "@/lib/qr";
import type { CertificateData } from "./Certificate";

/**
 * Renders the certificate PDF in the browser and saves it. The renderer
 * (~1 MB) is imported on click, not on page load.
 */
export function DownloadPdfButton({ data }: { data: CertificateData }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const [{ pdf }, mod] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./CertificatePDF"),
      ]);
      mod.registerCertificateFonts(window.location.origin);
      const qr = data.qrDataUrl ?? (await qrDataUrl(verifyUrl(data.id)));
      const blob = await pdf(
        <mod.CertificatePDF data={{ ...data, qrDataUrl: qr }} />,
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = mod.certificateFileName(data);
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "PDF generation failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <Button onClick={download} disabled={busy}>
        {busy ? "Preparing PDF…" : "Download PDF"}
      </Button>
      {error ? (
        <span className="font-mono text-12 text-vermilion">{error}</span>
      ) : null}
    </span>
  );
}
