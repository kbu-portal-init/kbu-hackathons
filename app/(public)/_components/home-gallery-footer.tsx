import { getGallerySettings } from "@/lib/data/gallery";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { HomeGalleryFooterClient } from "./home-gallery-footer-client";

export async function HomeGalleryFooter() {
    try {
        const [settings, locale] = await Promise.all([getGallerySettings(), getLocale()]);
        if (!settings?.isEnabled) return null;

        return <HomeGalleryFooterClient copy={getMessages(locale).home} />;
    } catch {
        return null;
    }
}
