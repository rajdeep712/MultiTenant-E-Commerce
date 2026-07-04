import { NextRequest, NextResponse } from "next/server";

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || "https://marketly.local";

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;
    const accessToken = req.cookies.get("accessToken");

    if (pathname.startsWith("/login") || pathname.startsWith("/signup")) {
        return NextResponse.next();
    }

    if (!accessToken) {
        return NextResponse.redirect(new URL("/login", WEB_URL));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next|_vercel|login|signup).*)"],
};
