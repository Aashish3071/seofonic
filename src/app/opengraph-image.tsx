import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The share card used by every page unless a page sets its own.
export const alt = "Seofonic: AI SEO for small businesses";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const mark = await readFile(join(process.cwd(), "public/seofonic-mark.png"));
  const markSrc = `data:image/png;base64,${mark.toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "#00463c",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={markSrc}
          width={64}
          height={64}
          alt=""
          style={{ borderRadius: 14 }}
        />
        <div style={{ fontSize: 44, fontWeight: 700 }}>Seofonic</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.08,
            maxWidth: 980,
          }}
        >
          See why customers can’t find you. Then fix it.
        </div>
        <div style={{ fontSize: 32, color: "#bcd8cf", maxWidth: 960 }}>
          SEO and AI search for small businesses, marketing teams and agencies.
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 28, color: "#ff8f7d" }}>
        Check. Choose. Write. Measure.
      </div>
    </div>,
    size,
  );
}
