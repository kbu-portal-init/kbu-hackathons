import type { NextRequest } from "next/server";
import { actionResultResponse } from "@/lib/api/response";
import { getKickoffStage } from "@/lib/data/kickoff";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest) {
    const stage = await getKickoffStage();
    return actionResultResponse({ ok: true, data: stage });
}
