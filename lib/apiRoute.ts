import type { NextResponse } from "next/server";
import { handleApiError } from "@/lib/apiResponse";

export type ApiRouteContext = {
  params?: Promise<Record<string, string>>;
};

type RouteHandlerResult = Promise<NextResponse | Response>;

function wrapWithErrorHandling<Ctx>(
  handler: (request: Request, context: Ctx) => RouteHandlerResult,
  logLabel?: string,
): (request: Request, context: Ctx) => RouteHandlerResult {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (e) {
      return handleApiError(e, logLabel);
    }
  };
}

export function withApiRoute<Ctx>(
  handler: (request: Request, context: Ctx) => RouteHandlerResult,
  logLabel?: string,
): (request: Request, context: Ctx) => RouteHandlerResult;

export function withApiRoute(
  handler: (request: Request) => RouteHandlerResult,
  logLabel?: string,
): (request: Request) => RouteHandlerResult;

export function withApiRoute(
  handler:
    | ((request: Request) => RouteHandlerResult)
    | ((request: Request, context: unknown) => RouteHandlerResult),
  logLabel?: string,
) {
  if (handler.length < 2) {
    const requestOnly = handler as (request: Request) => RouteHandlerResult;
    return async (request: Request) => {
      try {
        return await requestOnly(request);
      } catch (e) {
        return handleApiError(e, logLabel);
      }
    };
  }
  return wrapWithErrorHandling(
    handler as (request: Request, context: unknown) => RouteHandlerResult,
    logLabel,
  );
}
