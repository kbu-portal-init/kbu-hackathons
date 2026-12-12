import Image from "next/image";
import type { CreditCategoryDTO } from "@/lib/contracts/credits";

function MemberCard({ name, role, imageUrl }: { name: string; role: string | null; imageUrl: string | null }) {
    return (
        <article className="border-2 border-border bg-card">
            <div className="aspect-[4/5] overflow-hidden border-b-2 border-border bg-secondary">
                {imageUrl ? (
                    <Image
                        src={imageUrl}
                        alt={name}
                        width={640}
                        height={800}
                        unoptimized
                        className="size-full object-cover"
                    />
                ) : (
                    <div className="flex size-full items-center justify-center bg-primary/10">
                        <span className="font-display text-7xl font-bold text-primary/40">{name.charAt(0) || "?"}</span>
                    </div>
                )}
            </div>
            <div className="p-4">
                <h3 className="font-display text-xl font-bold leading-tight text-foreground">{name}</h3>
                {role ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{role}</p> : null}
            </div>
        </article>
    );
}

export function CreditsPageContent({ categories }: { categories: CreditCategoryDTO[] }) {
    return (
        <main className="bg-background text-foreground">
            <section className="border-b-2 border-border bg-primary text-primary-foreground">
                <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
                    <p className="font-display text-xs font-semibold tracking-[0.18em]">KBU HACKATHON 2026</p>
                    <h1 className="mt-4 font-display text-[clamp(3rem,10vw,6.5rem)] font-bold leading-[0.86] tracking-tight">
                        CREDITS
                    </h1>
                    <p className="mt-6 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
                        The people who made this hackathon happen.
                    </p>
                </div>
            </section>

            <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
                {categories.length === 0 ? (
                    <p className="border-2 border-dashed border-border bg-card p-12 text-center text-muted-foreground">
                        Credits will be announced soon.
                    </p>
                ) : (
                    <div className="space-y-14">
                        {categories.map((category) => (
                            <section key={category.id} aria-labelledby={`credit-${category.id}`}>
                                <div className="flex items-end gap-4 border-b-2 border-border/20 pb-4">
                                    <div>
                                        <p className="font-display text-xs font-semibold tracking-[0.14em] text-primary">
                                            CATEGORY
                                        </p>
                                        <h2
                                            id={`credit-${category.id}`}
                                            className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
                                        >
                                            {category.name}
                                        </h2>
                                    </div>
                                    <span className="ml-auto font-display text-sm font-semibold text-muted-foreground">
                                        {String(category.members.length).padStart(2, "0")}
                                    </span>
                                </div>

                                {category.members.length === 0 ? (
                                    <p className="mt-6 text-sm text-muted-foreground">No members listed yet.</p>
                                ) : (
                                    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                        {category.members.map((member) => (
                                            <MemberCard
                                                key={member.id}
                                                name={member.name}
                                                role={member.role}
                                                imageUrl={member.imageUrl}
                                            />
                                        ))}
                                    </div>
                                )}
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
}
