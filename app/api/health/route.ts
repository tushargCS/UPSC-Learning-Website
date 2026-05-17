import { prisma } from "@/db/prisma";
import { serviceUnavailable } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const GET = withApiRoute(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (e) {
    const message = e instanceof Error ? e.message : "Database unreachable";
    throw serviceUnavailable(message);
  }
  return jsonOk({
    status: "ok",
    timestamp: new Date().toISOString(),
    database: "connected",
  });
}, "[health GET]");
