import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const categories = [
    {
        id: "credit-category-special-person",
        name: "Special Person",
        members: [
            { name: "Special Guest Name", role: "Guest of Honor" },
        ],
    },
    {
        id: "credit-category-judges",
        name: "Judges",
        members: [
            { name: "Judge Name", role: "Judge" },
        ],
    },
    {
        id: "credit-category-org-it-staff",
        name: "Org IT Staff (Us)",
        members: [
            { name: "IT Staff Name", role: "Developer" },
        ],
    },
    {
        id: "credit-category-organizers-staff",
        name: "Organizers & Staff",
        members: [
            { name: "Organizer Name", role: "Organizer" },
        ],
    },
    {
        id: "credit-category-participant-team-members",
        name: "Participant Team Members",
        members: [
            { name: "Participant Name", role: "Team Member" },
        ],
    },
] as const;

async function main() {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
        throw new Error("Credit seed cannot run in production.");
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
        const counts = await prisma.$transaction(async (tx) => {
            let memberCount = 0;
            for (const [categoryIndex, category] of categories.entries()) {
                await tx.creditCategory.upsert({
                    where: { id: category.id },
                    create: { id: category.id, name: category.name, sortOrder: categoryIndex },
                    update: { name: category.name, sortOrder: categoryIndex },
                });

                for (const [memberIndex, member] of category.members.entries()) {
                    const id = `${category.id}-member-${String(memberIndex + 1).padStart(2, "0")}`;
                    await tx.creditMember.upsert({
                        where: { id },
                        create: {
                            id,
                            categoryId: category.id,
                            name: member.name,
                            role: member.role,
                            sortOrder: memberIndex,
                        },
                        update: {
                            categoryId: category.id,
                            name: member.name,
                            role: member.role,
                            sortOrder: memberIndex,
                        },
                    });
                    memberCount += 1;
                }
            }

            const [storedCategories, storedMembers] = await Promise.all([
                tx.creditCategory.count({ where: { id: { in: categories.map((category) => category.id) } } }),
                tx.creditMember.count({
                    where: { categoryId: { in: categories.map((category) => category.id) } },
                }),
            ]);
            if (storedCategories !== categories.length || storedMembers !== memberCount) {
                throw new Error("Credit seed verification failed; transaction rolled back.");
            }
            return { categories: storedCategories, members: storedMembers };
        });

        console.log("Seeded credit data:", counts);
        console.log("Manage it at /panel/credits and view at /credits.");
    } finally {
        await prisma.$disconnect();
        await pool.end();
    }
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Credit seed failed.");
    process.exitCode = 1;
});
