import { authConfigured, handlers } from "@mh/auth";
import type { NextRequest } from "next/server";
export const GET = (request: NextRequest) => authConfigured() ? handlers.GET(request) : new Response(null,{status:503});
export const POST = (request: NextRequest) => authConfigured() ? handlers.POST(request) : new Response(null,{status:503});
