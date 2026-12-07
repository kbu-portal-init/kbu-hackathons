import "server-only";

import ExcelJS from "exceljs";
import type { TeamExportRow } from "@/lib/contracts/teams";

const BANGKOK_TIMEZONE = "Asia/Bangkok";

const bangkokFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: BANGKOK_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
});

function toBangkokExcelDate(value: Date): Date {
    const parts = bangkokFormatter.formatToParts(value);
    const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value ?? "0");
    const hour = get("hour") === 24 ? 0 : get("hour");
    return new Date(Date.UTC(get("year"), get("month") - 1, get("day"), hour, get("minute"), get("second")));
}

function statusStyle(status: string): Pick<ExcelJS.Style, "fill" | "font"> | undefined {
    switch (status) {
        case "ACTIVE":
            return {
                fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } },
                font: { color: { argb: "FF166534" } },
            };
        case "BANNED":
            return {
                fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEE2E2" } },
                font: { color: { argb: "FF991B1B" } },
            };
        case "ARCHIVED":
            return {
                fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } },
                font: { color: { argb: "FF374151" } },
            };
        default:
            return undefined;
    }
}

function verifiedStyle(value: string): Partial<ExcelJS.Font> | undefined {
    if (value === "Yes") return { color: { argb: "FF166534" } };
    if (value === "No") return { color: { argb: "FF991B1B" } };
    return undefined;
}

export async function buildTeamsWorkbook(rows: TeamExportRow[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Teams", {
        views: [{ state: "frozen", xSplit: 1, ySplit: 1 }],
        pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });

    sheet.columns = [
        { header: "Team name", key: "teamName", width: 28 },
        { header: "Login name", key: "loginName", width: 22 },
        { header: "Program", key: "program", width: 22 },
        { header: "Status", key: "status", width: 14 },
        { header: "Member name", key: "memberName", width: 26 },
        { header: "Member role", key: "memberRole", width: 18 },
        { header: "Member email", key: "memberEmail", width: 34 },
        { header: "Email verified", key: "emailVerified", width: 15 },
        { header: "Is leader", key: "isLeader", width: 12 },
        { header: "Member verified at", key: "memberVerifiedAt", width: 20 },
        { header: "Members", key: "memberCount", width: 10 },
        { header: "Submission status", key: "submissionStatus", width: 18 },
        { header: "Submission title", key: "submissionTitle", width: 34 },
        { header: "Submitted at", key: "submittedAt", width: 20 },
        { header: "Created at", key: "createdAt", width: 20 },
        { header: "Team ID", key: "teamId", width: 28 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.height = 30;
    headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
        cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    });

    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columns.length } };
    sheet.pageSetup.printTitlesRow = "1:1";

    let previousTeamId: string | undefined;

    for (const row of rows) {
        const excelRow = sheet.addRow({
            ...row,
            memberVerifiedAt: row.memberVerifiedAt ? toBangkokExcelDate(row.memberVerifiedAt) : null,
            submittedAt: row.submittedAt ? toBangkokExcelDate(row.submittedAt) : null,
            createdAt: row.createdAt ? toBangkokExcelDate(row.createdAt) : null,
        });

        const isNewGroup = previousTeamId !== undefined && previousTeamId !== row.teamId;
        excelRow.height = 24;

        excelRow.eachCell((cell, colNumber) => {
            const columnKey = sheet.columns[colNumber - 1]?.key;
            cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
            cell.border = {
                bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
                ...(isNewGroup ? { top: { style: "medium", color: { argb: "FF9CA3AF" } } } : {}),
            };

            if (columnKey === "memberVerifiedAt" || columnKey === "submittedAt" || columnKey === "createdAt") {
                if (cell.value instanceof Date) cell.numFmt = "yyyy-mm-dd hh:mm";
            }
            if (columnKey === "status") {
                const style = statusStyle(String(cell.value ?? ""));
                if (style?.fill) cell.fill = style.fill;
                if (style?.font) cell.font = { ...(cell.font ?? {}), ...style.font };
            }
            if (columnKey === "emailVerified") {
                const font = verifiedStyle(String(cell.value ?? ""));
                if (font) cell.font = { ...(cell.font ?? {}), ...font };
            }
        });

        previousTeamId = row.teamId;
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
}
