import { NextResponse } from "next/server";
import {
  ALLOWED_ORDER_STATUSES,
  handleApiError,
  isValidOrderStatus,
  parseJsonBody,
} from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  try {
    const order = await prisma.orderLog.findUnique({
      where: { id },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to fetch order.");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { status } = parsed.data;

  if (!isValidOrderStatus(status)) {
    return NextResponse.json(
      {
        error: `Invalid status. Allowed values: ${ALLOWED_ORDER_STATUSES.join(", ")}.`,
      },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.orderLog.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to update order status.");
  }
}
