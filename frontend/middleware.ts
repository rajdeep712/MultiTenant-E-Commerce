import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
    const refreshToken = req.cookies.get("refreshToken");

    const pathname = req.nextUrl.pathname;

    if (
        (pathname === "/login" || pathname === "/signup") &&
        refreshToken
    ) {
        return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/login", "/signup"],
};