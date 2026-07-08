import QRCode from "qrcode";
import { BRAND } from "@/lib/brand.config";

/** QR PNG as a data URL. Works in the browser and in Node. */
export async function qrDataUrl(text: string, size = 512): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 0,
    width: size,
    color: { dark: BRAND.colors.ink, light: "#FFFFFF" },
  });
}
