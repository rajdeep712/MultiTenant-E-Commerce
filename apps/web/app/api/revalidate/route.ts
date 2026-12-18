import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const secret = request.headers.get("x-revalidate-secret");
  const expected = process.env.REVALIDATE_SECRET?.trim();

  if (!expected || secret !== expected) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const rawTags =
    payload && typeof payload === "object" && "tags" in payload
      ? (payload as { tags?: unknown }).tags
      : null;

  const tags = Array.isArray(rawTags)
    ? [
        ...new Set(
          rawTags.filter(
            (tag): tag is string =>
              typeof tag === "string" && tag.trim().length > 0,
          ),
        ),
      ]
    : [];

  if (tags.length === 0) {
    return NextResponse.json(
      { success: false, message: "No tags provided." },
      { status: 400 },
    );
  }

  for (const tag of tags) {
    revalidateTag(tag);
  }

  return NextResponse.json({ success: true, revalidated: tags });
}
