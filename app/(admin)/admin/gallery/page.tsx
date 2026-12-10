import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";

export default async function AdminGalleryPage() {
    await requireAdmin();
    redirect("/panel/gallery");
}
