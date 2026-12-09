import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  handleApiError,
  parseIntValue,
  parseJsonBody,
  slugify,
  trimToNonEmpty,
  trimToNull,
} from "@/lib/api-utils";
import { requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  try {
    const [category, activeProducts] = await Promise.all([
      prisma.category.findUnique({
        where: { id },
        include: {
          _count: {
            select: { products: true },
          },
        },
      }),
      prisma.product.count({
        where: { categoryId: id, inStock: true },
      }),
    ]);

    if (!category) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        ...category,
        _count: {
          products: category._count.products,
          activeProducts,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to fetch category.");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const { id } = await context.params;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { data } = parsed;
  const updateData: Prisma.CategoryUpdateInput = {};

  if ("nameTr" in data) {
    const nameTr = trimToNonEmpty(data.nameTr);
    if (!nameTr) {
      return NextResponse.json(
        { error: "nameTr must be a non-empty string." },
        { status: 400 }
      );
    }
    updateData.nameTr = nameTr;
  }

  if ("nameAr" in data) {
    updateData.nameAr = trimToNull(data.nameAr);
  }

  if ("nameEn" in data) {
    updateData.nameEn = trimToNull(data.nameEn);
  }

  if ("icon" in data) {
    updateData.icon = trimToNull(data.icon);
  }

  if ("sortOrder" in data) {
    const parsedSort = parseIntValue(data.sortOrder);
    if (parsedSort === null) {
      return NextResponse.json(
        { error: "sortOrder must be an integer." },
        { status: 400 }
      );
    }
    updateData.sortOrder = parsedSort;
  }

  if ("slug" in data) {
    const rawSlug = trimToNonEmpty(data.slug);
    if (!rawSlug) {
      return NextResponse.json(
        { error: "slug must be a non-empty string." },
        { status: 400 }
      );
    }
    const cleanSlug = slugify(rawSlug);
    if (!cleanSlug) {
      return NextResponse.json(
        { error: "slug does not contain valid URL characters." },
        { status: 400 }
      );
    }
    updateData.slug = cleanSlug;
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json(
      { error: "No valid fields provided for update." },
      { status: 400 }
    );
  }

  try {
    const [updated, activeProducts] = await Promise.all([
      prisma.category.update({
        where: { id },
        data: updateData,
        include: {
          _count: {
            select: { products: true },
          },
        },
      }),
      prisma.product.count({
        where: { categoryId: id, inStock: true },
      }),
    ]);

    return NextResponse.json(
      {
        ...updated,
        _count: {
          products: updated._count.products,
          activeProducts,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to update category.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const { id } = await context.params;

  try {
    await prisma.category.delete({
      where: { id },
    });

    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to delete category.");
  }
}
