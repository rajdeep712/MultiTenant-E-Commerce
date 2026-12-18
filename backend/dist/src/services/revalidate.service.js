const REVALIDATE_TIMEOUT_MS = 1500;
export const revalidateCatalogTags = (tags) => {
    const base = process.env.FRONTEND_URL?.trim().replace(/\/+$/, "");
    const secret = process.env.REVALIDATE_SECRET?.trim();
    const uniqueTags = [...new Set(tags.filter(Boolean))];
    if (!base || !secret || uniqueTags.length === 0)
        return;
    void fetch(`${base}/api/revalidate`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-revalidate-secret": secret,
        },
        body: JSON.stringify({ tags: uniqueTags }),
        signal: AbortSignal.timeout(REVALIDATE_TIMEOUT_MS),
    }).catch(() => undefined);
};
