import { NextRequest, NextResponse } from "next/server";
import { ZodSchema, ZodError } from "zod";

/** Middleware: validate request body against a Zod schema */
export function validateBody<T>(
  schema: ZodSchema<T>,
  handler: (req: NextRequest, body: T) => Promise<NextResponse>,
) {
  return async (req: NextRequest) => {
    try {
      const raw = await req.json();
      const body = schema.parse(raw);
      return handler(req, body);
    } catch (err) {
      if (err instanceof ZodError) {
        return NextResponse.json(
          {
            error: "Validation failed",
            details: err.errors.map((e) => ({
              path: e.path.join("."),
              message: e.message,
            })),
          },
          { status: 400 },
        );
      }
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 },
      );
    }
  };
}

/** Validate query parameters against a Zod schema */
export function parseSearchParams<T>(
  schema: ZodSchema<T>,
  searchParams: URLSearchParams,
): { data: T } | { error: string; details: { path: string; message: string }[] } {
  const raw: Record<string, string | string[]> = {};
  for (const [key, value] of searchParams.entries()) {
    if (raw[key]) {
      const existing = raw[key];
      raw[key] = Array.isArray(existing) ? [...existing, value] : [existing, value];
    } else {
      raw[key] = value;
    }
  }

  try {
    const data = schema.parse(raw);
    return { data };
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        error: "Invalid query parameters",
        details: err.errors.map((e) => ({
          path: e.path.join("."),
          message: e.message,
        })),
      };
    }
    return { error: "Invalid query parameters", details: [] };
  }
}
