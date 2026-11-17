import { NextResponse } from "next/server";

/** Simple health check endpoint. */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "marshall-store",
    time: new Date().toISOString(),
  });
}
