import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
export async function GET() {
  const config = await prisma.brandingConfig.findUnique({ where: { id: "global" }, select: { siteName: true, logoLightUrl: true } }).catch(() => null);
  return NextResponse.json(config || { siteName: "GeoNaija", logoLightUrl: null }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
