import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

const APK_PATH = path.join(process.cwd(), "public", "downloads", "jewelfront-mobile.apk");

export async function HEAD() {
  if (!fs.existsSync(APK_PATH)) {
    return new NextResponse(null, { status: 404 });
  }
  const stat = fs.statSync(APK_PATH);
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Length": String(stat.size),
    },
  });
}

export async function GET() {
  if (!fs.existsSync(APK_PATH)) {
    return NextResponse.json(
      {
        available: false,
        message:
          "APK not uploaded yet. Build mobile-android/ in Android Studio and place the APK at web/public/downloads/jewelfront-mobile.apk.",
      },
      { status: 404 }
    );
  }

  const fileBuffer = fs.readFileSync(APK_PATH);
  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": 'attachment; filename="JewelFront-Mobile.apk"',
      "Content-Length": String(fileBuffer.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
