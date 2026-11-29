import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { exportRegistrationsSchema } from "@/lib/contracts/registration";
import { listRegistrationsForExport } from "@/lib/data/registrations";
import { buildRegistrationsWorkbook } from "@/lib/export/registrations-xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function buildFilename(status?: string, program?: string): string {
    const date = new Date().toISOString().slice(0, 10);
    const parts = ["registrations", date];
    if (status) parts.push(status.toLowerCase());
    if (program) parts.push(program.toLowerCase());
    return `${parts.join("-")}.xlsx`;
}

export async function GET(request: Request) {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user || (session.user.banned && (!session.user.banExpires || session.user.banExpires > new Date()))) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "organizer" && session.user.role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const url = new URL(request.url);
    const parsed = exportRegistrationsSchema.safeParse({
        status: url.searchParams.get("status") ?? undefined,
        program: url.searchParams.get("program") ?? undefined,
    });
    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
    }

    const rows = await listRegistrationsForExport(parsed.data);
    const buffer = await buildRegistrationsWorkbook(rows);

    return new Response(new Uint8Array(buffer), {
        headers: {
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `attachment; filename="${buildFilename(parsed.data.status, parsed.data.program)}"`,
            "Cache-Control": "no-store",
        },
    });
}
