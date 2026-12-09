import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  handleApiError,
  normalizeSearchText,
  parseJsonBody,
  parseNonNegativeNumber,
  parsePositiveInt,
  trimToNonEmpty,
  trimToNull,
} from "@/lib/api-utils";
import { requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_IMAGE_URL = "/images/products/placeholder.svg";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get("category")?.trim();
    const searchParam = searchParams.get("search")?.trim();
    const featuredParam = searchParams.get("featured")?.trim().toLowerCase();
    const inStockOnlyParam = searchParams.get("inStockOnly")?.trim().toLowerCase();

    const where: Prisma.ProductWhereInput = {};

    if (categoryParam) {
      where.OR = [
        { categoryId: categoryParam },
        { category: { slug: categoryParam } },
      ];
    }

    if (featuredParam === "true") {
      where.featured = true;
    }

    if (inStockOnlyParam === "true") {
      where.inStock = true;
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });

    if (!searchParam) {
      return NextResponse.json(products, { status: 200 });
    }

    const query = normalizeSearchText(searchParam);
    const filtered = products.filter((product) => {
      const searchableFields = [
        product.nameTr,
        product.nameAr,
        product.nameEn,
        product.compatibleModels,
        product.sku,
      ];

      return searchableFields.some(
        (field) => field && normalizeSearchText(field).includes(query)
      );
    });

    return NextResponse.json(filtered, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to fetch products.");
  }
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { data } = parsed;

  const nameTr = trimToNonEmpty(data.nameTr);
  const categoryId = trimToNonEmpty(data.categoryId);
  const retailPrice = parseNonNegativeNumber(data.retailPrice);
  const wholesalePrice = parseNonNegativeNumber(data.wholesalePrice);
  const minWholesaleQty = parsePositiveInt(data.minWholesaleQty);

  const errors: string[] = [];
  if (!nameTr) errors.push("nameTr is required.");
  if (!categoryId) errors.push("categoryId is required.");
  if (retailPrice === null) {
    errors.push("retailPrice is required and must be a non-negative number.");
  }
  if (wholesalePrice === null) {
    errors.push("wholesalePrice is required and must be a non-negative number.");
  }
  if (minWholesaleQty === null) {
    errors.push("minWholesaleQty is required and must be an integer >= 1.");
  }

  if (data.inStock !== undefined && typeof data.inStock !== "boolean") {
    errors.push("inStock must be a boolean.");
  }
  if (data.featured !== undefined && typeof data.featured !== "boolean") {
    errors.push("featured must be a boolean.");
  }

  if (errors.length > 0) {
    return NextResponse.json(
      { error: "Validation failed.", details: errors },
      { status: 400 }
    );
  }

  try {
    const categoryExists = await prisma.category.findUnique({
      where: { id: categoryId! },
      select: { id: true },
    });

    if (!categoryExists) {
      return NextResponse.json(
        { error: "Specified categoryId does not exist." },
        { status: 400 }
      );
    }

    const created = await prisma.product.create({
      data: {
        sku: trimToNull(data.sku),
        nameTr: nameTr!,
        nameAr: trimToNull(data.nameAr),
        nameEn: trimToNull(data.nameEn),
        descriptionTr: trimToNull(data.descriptionTr),
        descriptionAr: trimToNull(data.descriptionAr),
        descriptionEn: trimToNull(data.descriptionEn),
        compatibleModels: trimToNull(data.compatibleModels),
        imageUrl: trimToNonEmpty(data.imageUrl) ?? DEFAULT_IMAGE_URL,
        retailPrice: retailPrice!,
        wholesalePrice: wholesalePrice!,
        minWholesaleQty: minWholesaleQty!,
        inStock: typeof data.inStock === "boolean" ? data.inStock : true,
        featured: typeof data.featured === "boolean" ? data.featured : false,
        categoryId: categoryId!,
      },
      include: {
        category: true,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create product.");
  }
}
