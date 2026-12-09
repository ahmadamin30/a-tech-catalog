import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  handleApiError,
  parseJsonBody,
  parseNonNegativeNumber,
  parsePositiveInt,
  trimToNonEmpty,
  trimToNull,
} from "@/lib/api-utils";
import { requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_IMAGE_URL = "/images/products/placeholder.svg";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(product, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to fetch product.");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const { id } = await context.params;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { data } = parsed;
  const updateData: Prisma.ProductUncheckedUpdateInput = {};
  const errors: string[] = [];

  if ("sku" in data) {
    updateData.sku = trimToNull(data.sku);
  }

  if ("nameTr" in data) {
    const nameTr = trimToNonEmpty(data.nameTr);
    if (!nameTr) {
      errors.push("nameTr must be a non-empty string.");
    } else {
      updateData.nameTr = nameTr;
    }
  }

  if ("nameAr" in data) {
    updateData.nameAr = trimToNull(data.nameAr);
  }

  if ("nameEn" in data) {
    updateData.nameEn = trimToNull(data.nameEn);
  }

  if ("descriptionTr" in data) {
    updateData.descriptionTr = trimToNull(data.descriptionTr);
  }

  if ("descriptionAr" in data) {
    updateData.descriptionAr = trimToNull(data.descriptionAr);
  }

  if ("descriptionEn" in data) {
    updateData.descriptionEn = trimToNull(data.descriptionEn);
  }

  if ("compatibleModels" in data) {
    updateData.compatibleModels = trimToNull(data.compatibleModels);
  }

  if ("imageUrl" in data) {
    updateData.imageUrl = trimToNonEmpty(data.imageUrl) ?? DEFAULT_IMAGE_URL;
  }

  if ("retailPrice" in data) {
    const retailPrice = parseNonNegativeNumber(data.retailPrice);
    if (retailPrice === null) {
      errors.push("retailPrice must be a non-negative number.");
    } else {
      updateData.retailPrice = retailPrice;
    }
  }

  if ("wholesalePrice" in data) {
    const wholesalePrice = parseNonNegativeNumber(data.wholesalePrice);
    if (wholesalePrice === null) {
      errors.push("wholesalePrice must be a non-negative number.");
    } else {
      updateData.wholesalePrice = wholesalePrice;
    }
  }

  if ("minWholesaleQty" in data) {
    const minWholesaleQty = parsePositiveInt(data.minWholesaleQty);
    if (minWholesaleQty === null) {
      errors.push("minWholesaleQty must be an integer >= 1.");
    } else {
      updateData.minWholesaleQty = minWholesaleQty;
    }
  }

  if ("inStock" in data) {
    if (typeof data.inStock !== "boolean") {
      errors.push("inStock must be a boolean.");
    } else {
      updateData.inStock = data.inStock;
    }
  }

  if ("featured" in data) {
    if (typeof data.featured !== "boolean") {
      errors.push("featured must be a boolean.");
    } else {
      updateData.featured = data.featured;
    }
  }

  if ("categoryId" in data) {
    const categoryId = trimToNonEmpty(data.categoryId);
    if (!categoryId) {
      errors.push("categoryId must be a non-empty string.");
    } else {
      updateData.categoryId = categoryId;
    }
  }

  if (errors.length > 0) {
    return NextResponse.json(
      { error: "Validation failed.", details: errors },
      { status: 400 }
    );
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json(
      { error: "No valid fields provided for update." },
      { status: 400 }
    );
  }

  try {
    if (typeof updateData.categoryId === "string") {
      const categoryExists = await prisma.category.findUnique({
        where: { id: updateData.categoryId },
        select: { id: true },
      });
      if (!categoryExists) {
        return NextResponse.json(
          { error: "Specified categoryId does not exist." },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to update product.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const { id } = await context.params;

  try {
    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to delete product.");
  }
}
