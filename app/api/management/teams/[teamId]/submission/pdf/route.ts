import { readFile } from "node:fs/promises";
import path from "node:path";
import { format } from "date-fns";
import { type NextRequest, NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getEventSettings } from "@/lib/data/event-settings";
import { getTeamDetail } from "@/lib/data/teams";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ teamId: string }> }) {
    await requireOrganizerOrAdmin();
    const { teamId } = await params;
    const [team, event] = await Promise.all([getTeamDetail(teamId), getEventSettings()]);

    if (!team?.submission) {
        return NextResponse.json({ error: "Team submission not found." }, { status: 404 });
    }

    const submission = team.submission;
    const eventTitle = event?.title ?? "Life at KBU Hackathon / 2026";
    const eventDate = event
        ? `${format(new Date(event.startsAt), "PPP")} - ${format(new Date(event.endsAt), "PPP")}`
        : "2026";
    const imageUrl = team.teamImageUrl ?? team.imageUrl;
    const submissionFont = await readFile(path.join(process.cwd(), "public/fonts/IBMPlexSansThai-Regular.ttf"));
    const document = new PDFDocument({ size: "A4", margin: 48, info: { Title: `${team.displayName} submission` } });
    document.font(submissionFont);
    const chunks: Buffer[] = [];

    document.on("data", (chunk: Buffer) => chunks.push(chunk));
    const completed = new Promise<Buffer>((resolve, reject) => {
        document.on("end", () => resolve(Buffer.concat(chunks)));
        document.on("error", reject);
    });

    document.fontSize(10).fillColor("#c2410c").text(eventTitle.toUpperCase());
    document.moveDown(0.4).fontSize(10).fillColor("#111111").text(eventDate);
    document.moveDown(1.2).moveTo(48, document.y).lineTo(547, document.y).lineWidth(2).stroke("#111111");
    document.moveDown(1.2).fontSize(9).fillColor("#666666").text("TEAM SUBMISSION");
    document.moveDown(0.35).fontSize(26).fillColor("#111111").text(team.displayName);
    document.moveDown(0.35).fontSize(15).text(submission.title);

    if (imageUrl) {
        try {
            const response = await fetch(imageUrl);
            if (response.ok) {
                const image = Buffer.from(await response.arrayBuffer());
                document.image(image, 48, document.y + 18, { fit: [120, 80] });
                document.moveDown(6);
            }
        } catch {
            // The submission remains exportable when the optional team image is unavailable.
        }
    }

    addSection(document, "Summary", submission.summary);
    addSection(document, "Problem", submission.problem);
    addSection(document, "Target users", submission.targetUsers);
    addSection(document, "Solution", submission.solution);
    addSection(document, "Technology stack", submission.technologyStack);
    if (submission.additionalNotes) addSection(document, "Additional notes", submission.additionalNotes);

    addHeading(document, "Team members");
    for (const member of team.members) {
        document.fontSize(10).fillColor("#111111").text(`${member.name} - ${member.role}`);
    }

    addHeading(document, "Links");
    for (const [label, value] of [
        ["Repository", submission.repositoryUrl],
        ["Demo", submission.demoUrl],
        ["Presentation", submission.presentationUrl],
        ["Demo video", submission.demoVideoUrl],
    ] as const) {
        if (value) document.fontSize(10).fillColor("#111111").text(`${label}: ${value}`);
    }

    document
        .moveDown(1.5)
        .fontSize(8)
        .fillColor("#666666")
        .text(
            submission.submittedAt
                ? `Submitted ${format(new Date(submission.submittedAt), "PPP")}`
                : "Draft submission",
        );
    document.end();

    const pdf = await completed;
    const filename = `${team.displayName.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "team"}-submission.pdf`;
    return new NextResponse(pdf as BodyInit, {
        headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Cache-Control": "private, no-store",
        },
    });
}

function addHeading(document: PDFKit.PDFDocument, title: string) {
    document.moveDown(1.2).fontSize(11).fillColor("#666666").text(title.toUpperCase());
    document.moveDown(0.35);
}

function addSection(document: PDFKit.PDFDocument, title: string, value: string) {
    addHeading(document, title);
    document.fontSize(10).fillColor("#111111").text(value, { lineGap: 4 });
}
