import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { actionResultResponse } from "@/lib/api/response";
import { getKickoffStage } from "@/lib/data/kickoff";
import { checkKickoffRateLimit } from "@/lib/services/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const rateLimit = await checkKickoffRateLimit(request.headers);
    if (!rateLimit.success) {
        return NextResponse.json(
            { ok: false, error: { code: "RATE_LIMITED", message: "Too many requests. Please try again shortly." } },
            { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
        );
    }

    const stage = await getKickoffStage();
    return actionResultResponse({ ok: true, data: stage });
}
