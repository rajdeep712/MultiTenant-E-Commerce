import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;
    const accessToken = req.cookies.get("accessToken");

    // Protect auth pages — redirect authenticated users away
    if (pathname === "/login" || pathname === "/signup") {
        if (accessToken) {
            return NextResponse.redirect(new URL("/", req.url));
        }
        return NextResponse.next();
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/login", "/signup"],
};