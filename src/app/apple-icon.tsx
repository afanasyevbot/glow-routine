import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";

// Use nodejs runtime so we can read local files (base64-embed the illustration)
export const runtime = "nodejs";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const imgBuffer = fs.readFileSync(path.join(process.cwd(), "public/icons/glow-icon.png"));
  const dataUrl = `data:image/png;base64,${imgBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #c084c0 0%, #8f4e8f 100%)",
          borderRadius: 36,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dataUrl}
          width={136}
          height={136}
          style={{ objectFit: "contain" }}
          alt=""
        />
      </div>
    ),
    { ...size }
  );
}
