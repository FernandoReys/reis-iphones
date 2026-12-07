import { ImageResponse } from "next/og";

export const alt = "Reis iPhones: iPhones novos e seminovos com garantia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 55%, #dbeafe 100%)", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "#111827", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 24, height: 38, borderRadius: 7, border: "4px solid #fff" }} />
          </div>
          <div style={{ fontSize: 36, fontWeight: 700, color: "#111827" }}>Reis iPhones</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, color: "#111827", letterSpacing: -2, lineHeight: 1.05 }}>Seu próximo iPhone,</div>
          <div style={{ fontSize: 76, fontWeight: 700, color: "#64748B", letterSpacing: -2, lineHeight: 1.05 }}>com quem entende.</div>
          <div style={{ marginTop: 28, fontSize: 30, color: "#2563EB" }}>Novos e seminovos com garantia · Pague na retirada</div>
        </div>
      </div>
    ),
    size,
  );
}
