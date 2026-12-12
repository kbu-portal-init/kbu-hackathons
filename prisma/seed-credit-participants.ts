import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient, type TeamMemberRole } from "@/generated/prisma/client";

const CATEGORY_ID = "credit-category-participant-team-members";
const CATEGORY_NAME = "Participant Team Members";

function formatRole(role: TeamMemberRole): string {
    return role
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

async function main() {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
        throw new Error("Credit participant seed cannot run in production.");
    }
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required.");
    const target = new URL(connectionString);
    const targetLabel = `${target.hostname}:${target.port || "5432"}${target.pathname}`;
    console.log(`Database target: ${targetLabel}`);
    if (process.env.CREDIT_SEED_DEV_TARGET !== targetLabel) {
        throw new Error(`Confirm this is a development database by setting CREDIT_SEED_DEV_TARGET=${targetLabel}`);
    }

    const pool = new Pool({ connectionString, connectionTimeoutMillis: 10000 });
    const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

    try {
        const teamMembers = await prisma.teamMember.findMany({
            where: {
                team: {
                    archivedAt: null,
                    registration: { status: "APPROVED" },
                },
            },
            select: { id: true, name: true, role: true },
            orderBy: [{ team: { createdAt: "asc" } }, { createdAt: "asc" }],
        });

        const counts = await prisma.$transaction(async (tx) => {
            const category = await tx.creditCategory.upsert({
                where: { id: CATEGORY_ID },
                create: { id: CATEGORY_ID, name: CATEGORY_NAME, sortOrder: 99 },
                update: { name: CATEGORY_NAME },
            });

            const keepIds: string[] = [];
            for (const [index, member] of teamMembers.entries()) {
                const id = `credit-participant-${member.id}`;
                keepIds.push(id);
                await tx.creditMember.upsert({
                    where: { id },
                    create: {
                        id,
                        categoryId: category.id,
                        name: member.name,
                        role: formatRole(member.role),
                        sortOrder: index,
                    },
                    update: {
                        categoryId: category.id,
                        name: member.name,
                        role: formatRole(member.role),
                        sortOrder: index,
                    },
                });
            }

            await tx.creditMember.deleteMany({
                where: { categoryId: category.id, id: { notIn: keepIds } },
            });

            const members = await tx.creditMember.count({ where: { categoryId: category.id } });
            return { category: category.name, members };
        });

        console.log("Seeded participant credits:", counts);
        console.log("Manage it at /panel/credits and view at /credits.");
    } finally {
        await prisma.$disconnect();
        await pool.end();
    }
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Credit participant seed failed.");
    process.exitCode = 1;
});
