import { listCreditCategories } from "@/lib/data/credits";
import { CreditsManagement } from "./credits-management";

export async function CreditsContent() {
    return <CreditsManagement categories={await listCreditCategories()} />;
}
