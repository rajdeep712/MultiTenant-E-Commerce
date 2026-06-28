import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;

    // Only protect auth pages
    if (pathname !== "/login" && pathname !== "/signup") {
        return NextResponse.next();
    }

    const accessToken = req.cookies.get("accessToken");

    // Already authenticated → never render login/signup
    if (accessToken) {
        return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/login", "/signup"],
};