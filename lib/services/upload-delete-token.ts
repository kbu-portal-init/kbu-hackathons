import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_TTL_MS = 60 * 60 * 1000;

type ManagementUploadDeleteScope = {
    key: string;
    teamId: string;
    memberId: string;
};

function getSigningKey(): Buffer {
    const secret = process.env.BETTER_AUTH_SECRET;
    if (!secret) throw new Error("BETTER_AUTH_SECRET is required to sign upload deletion tokens");

    return createHmac("sha256", secret).update("management-upload-delete:v1").digest();
}

function createSignature(expiresAt: string, scope: ManagementUploadDeleteScope): string {
    return createHmac("sha256", getSigningKey())
        .update(`${expiresAt}\n${scope.teamId}\n${scope.memberId}\n${scope.key}`)
        .digest("base64url");
}

export function createManagementUploadDeleteToken(scope: ManagementUploadDeleteScope): string {
    const expiresAt = String(Date.now() + TOKEN_TTL_MS);
    return `${expiresAt}.${createSignature(expiresAt, scope)}`;
}

export function verifyManagementUploadDeleteToken(
    token: string | undefined,
    scope: ManagementUploadDeleteScope,
): boolean {
    if (!token) return false;

    const [expiresAt, signature, extra] = token.split(".");
    if (!expiresAt || !signature || extra !== undefined || !/^\d+$/.test(expiresAt)) return false;

    const expiration = Number(expiresAt);
    const now = Date.now();
    if (!Number.isSafeInteger(expiration) || expiration <= now || expiration > now + TOKEN_TTL_MS) return false;
    if (!/^[A-Za-z0-9_-]{43}$/.test(signature)) return false;

    const expected = Buffer.from(createSignature(expiresAt, scope), "base64url");
    const actual = Buffer.from(signature, "base64url");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
}
