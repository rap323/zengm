import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken, type JwtPayload } from "@/lib/auth";
import type { UserRole } from "@/types/auth";

export interface AuthenticatedRequest extends NextRequest {
  user: JwtPayload;
}

/** Extract and verify JWT from Authorization header */
export function getAuthUser(req: NextRequest): JwtPayload | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  try {
    return verifyAccessToken(token);
  } catch {
    return null;
  }
}

/** Middleware: require authenticated user */
export function requireAuth(
  handler: (req: NextRequest, user: JwtPayload) => Promise<NextResponse>,
) {
  return async (req: NextRequest) => {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }
    return handler(req, user);
  };
}

/** Middleware: require specific role(s) */
export function requireRole(
  roles: UserRole[],
  handler: (req: NextRequest, user: JwtPayload) => Promise<NextResponse>,
) {
  return requireAuth(async (req, user) => {
    if (!roles.includes(user.role)) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    return handler(req, user);
  });
}

/** Helper to create a JSON error response */
export function errorResponse(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** Helper to create a JSON success response */
export function successResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}
