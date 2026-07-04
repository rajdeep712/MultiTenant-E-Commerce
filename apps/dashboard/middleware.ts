import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;
    const accessToken = req.cookies.get("accessToken");

    if (pathname.startsWith("/login") || pathname.startsWith("/signup")) {
        return NextResponse.next();
    }

    if (!accessToken) {
        return NextResponse.redirect(new URL("/login", req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next|_vercel|login|signup).*)"],
};
