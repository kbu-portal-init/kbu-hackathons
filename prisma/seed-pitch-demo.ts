import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient, type TeamMemberRole } from "@/generated/prisma/client";
import { studentEmailSchema } from "@/lib/contracts/email";
import { submissionFinalizationSchema } from "@/lib/contracts/submissions";

const projects = [
    "Byte Bloom",
    "Circuit Crew",
    "Pixel Pioneers",
    "Cloud Compass",
    "Mint Matrix",
    "Orbit Labs",
    "Code Canopy",
    "Signal Squad",
    "Nova Nodes",
    "Data Daisies",
    "Logic Lanterns",
    "Patch Partners",
    "Binary Bridge",
    "Green Threads",
    "Echo Engineers",
    "Spark Studio",
    "Open Horizons",
    "Neon Nest",
    "Parallel Paths",
    "Tomorrow Together",
] as const;
const roles: TeamMemberRole[] = ["LEADER", "DEVELOPER", "DESIGNER", "PRESENTER"];
const names = ["Alex", "Jamie", "Morgan", "Riley"];
const marker = "Development fixture: pitch-demo-v1";

async function main() {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
        throw new Error("Pitch demo seed cannot run in production.");
    }
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required.");
    const target = new URL(connectionString);
    const targetLabel = `${target.hostname}:${target.port || "5432"}${target.pathname}`;
    console.log(`Database target: ${targetLabel}`);
    if (process.env.PITCH_DEMO_DEV_TARGET !== targetLabel) {
        throw new Error(`Confirm this is a development database by setting PITCH_DEMO_DEV_TARGET=${targetLabel}`);
    }

    const pool = new Pool({ connectionString, connectionTimeoutMillis: 10000 });
    const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
    const ids = projects.map((_, index) => `pitch-demo-team-${String(index + 1).padStart(2, "0")}`);
    try {
        const counts = await prisma.$transaction(
            async (tx) => {
                const now = new Date();
                for (const [index, name] of projects.entries()) {
                    const id = ids[index];
                    const loginName = `pitch-demo-${String(index + 1).padStart(2, "0")}`;
                    const existing = await tx.team.findFirst({
                        where: { OR: [{ id }, { loginName }] },
                        include: { registration: true, members: true },
                    });
                    if (
                        existing &&
                        (existing.id !== id ||
                            existing.loginName !== loginName ||
                            existing.registration?.applicationNotes !== marker ||
                            existing.userId ||
                            existing.members.some(
                                (member) => !roles.some((_, slot) => member.id === `${id}-member-${slot + 1}`),
                            ))
                    ) {
                        throw new Error(`Fixture collision for ${loginName}; no changes committed.`);
                    }
                    const teamData = {
                        loginName,
                        displayName: `[Demo] ${name}`,
                        program: index % 2 === 0 ? ("THAI_PROGRAM" as const) : ("INTERNATIONAL_PROGRAM" as const),
                        archivedAt: null,
                    };
                    await tx.team.upsert({ where: { id }, create: { id, ...teamData }, update: teamData });
                    await tx.registration.upsert({
                        where: { teamId: id },
                        create: { teamId: id, status: "APPROVED", submittedAt: now, applicationNotes: marker },
                        update: { status: "APPROVED", withdrawnAt: null },
                    });
                    for (const [slot, role] of roles.entries()) {
                        const memberId = `${id}-member-${slot + 1}`;
                        const member = {
                            teamId: id,
                            name: `${names[slot]} ${name.split(" ")[0]}`,
                            studentEmail: studentEmailSchema.parse(
                                `u${900000000000 + index * 4 + slot + 1}@ms.kbu.ac.th`,
                            ),
                            studentEmailVerifiedAt: null,
                            role,
                        };
                        await tx.teamMember.upsert({
                            where: { id: memberId },
                            create: { id: memberId, ...member },
                            update: member,
                        });
                    }
                    const submission = submissionFinalizationSchema.parse({
                        title: `Lorem Ipsum ${String(index + 1).padStart(2, "0")}`,
                        summary:
                            "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
                        problem:
                            "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
                        targetUsers: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
                        solution:
                            "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
                        technologyStack: "Lorem ipsum, dolor sit amet, consectetur adipiscing elit",
                        repositoryUrl: `https://example.com/${loginName}/repository`,
                        presentationUrl: `https://example.com/${loginName}/slides`,
                        demoUrl: index % 3 ? `https://example.com/${loginName}/demo` : undefined,
                        demoVideoUrl: index % 4 ? undefined : `https://example.com/${loginName}/video`,
                        additionalNotes:
                            index % 2 ? undefined : "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
                    });
                    const data = {
                        ...submission,
                        demoUrl: submission.demoUrl ?? null,
                        demoVideoUrl: submission.demoVideoUrl ?? null,
                        additionalNotes: submission.additionalNotes ?? null,
                        status: "SUBMITTED" as const,
                        submittedAt: now,
                    };
                    await tx.submission.upsert({
                        where: { teamId: id },
                        create: { teamId: id, ...data },
                        update: data,
                    });
                }
                const teams = await tx.team.findMany({
                    where: {
                        id: { in: ids },
                        archivedAt: null,
                        registration: { status: "APPROVED" },
                        submission: { status: "SUBMITTED" },
                    },
                    include: { _count: { select: { members: true } } },
                });
                if (teams.length !== 20 || teams.some((team) => team._count.members !== 4)) {
                    throw new Error("Fixture verification failed; transaction rolled back.");
                }
                return {
                    approvedEligibleTeams: teams.length,
                    members: teams.reduce((sum, team) => sum + team._count.members, 0),
                    finalSubmissions: teams.length,
                };
            },
            { timeout: 120000 },
        );
        console.log("Verified demo fixtures:", counts);
        console.log("Saved pitch order unchanged. Spin from /panel/pitch-day to include the demo teams.");
    } finally {
        await prisma.$disconnect();
        await pool.end();
    }
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Pitch demo seed failed.");
    process.exitCode = 1;
});
