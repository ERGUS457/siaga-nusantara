import { NextResponse } from "next/server";
import { getBmkgFeed } from "../../../lib/bmkg";
import type { BmkgFeed } from "../../../lib/types";

export const revalidate = 60;

export async function GET(): Promise<NextResponse> {
  try {
    const feed = await getBmkgFeed();
    return NextResponse.json(feed);
  } catch (error) {
    console.error("[api/disasters] Gagal mengambil feed BMKG:", error);
    const fallback: BmkgFeed = {
      latest: null,
      recent: [],
      felt: [],
      fetchedAt: new Date().toISOString(),
      source: "fallback",
    };
    return NextResponse.json(fallback);
  }
}
