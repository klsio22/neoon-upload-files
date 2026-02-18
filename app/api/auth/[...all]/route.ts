// This route is no longer used - using native Next.js auth instead
// The actual auth endpoints are in ./sign-in, ./sign-up, ./logout, and ./session
// If requests still come here, return 404

import { NextResponse } from "next/server";

export const GET = () => NextResponse.json({ error: "Not found" }, { status: 404 });
export const POST = () => NextResponse.json({ error: "Not found" }, { status: 404 });
export const PUT = () => NextResponse.json({ error: "Not found" }, { status: 404 });
export const DELETE = () => NextResponse.json({ error: "Not found" }, { status: 404 });
