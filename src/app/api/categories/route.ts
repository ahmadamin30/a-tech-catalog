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

async function generateUniqueCategorySlug(baseSource: string): Promise<string> {
  const baseSlug = slugify(baseSource) || "category";
  const existing = await prisma.category.findMany({
    where: {
      slug: {
        startsWith: baseSlug,
      },
    },
    select: { slug: true },
  });

  const existingSet = new Set(existing.map((c) => c.slug));
  if (!existingSet.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;
  while (existingSet.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }
  return `${baseSlug}-${suffix}`;
}

export async function GET() {
  try {
    const [categories, activeCounts] = await Promise.all([
      prisma.category.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          _count: {
            select: { products: true },
          },
        },
      }),
      prisma.product.groupBy({
        by: ["categoryId"],
        where: { inStock: true },
        _count: { _all: true },
      }),
    ]);

    const activeCountMap = new Map(
      activeCounts.map((entry) => [entry.categoryId, entry._count._all])
    );

    const payload = categories.map((category) => ({
      ...category,
      _count: {
        products: category._count.products,
        activeProducts: activeCountMap.get(category.id) ?? 0,
      },
    }));

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to fetch categories.");
  }
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { data } = parsed;
  const nameTr = trimToNonEmpty(data.nameTr);

  if (!nameTr) {
    return NextResponse.json(
      { error: "nameTr is required and must be a non-empty string." },
      { status: 400 }
    );
  }

  let sortOrder = 0;
  if (data.sortOrder !== undefined) {
    const parsedSort = parseIntValue(data.sortOrder);
    if (parsedSort === null) {
      return NextResponse.json(
        { error: "sortOrder must be an integer." },
        { status: 400 }
      );
    }
    sortOrder = parsedSort;
  }

  const nameAr = trimToNull(data.nameAr);
  const nameEn = trimToNull(data.nameEn);
  const icon = trimToNull(data.icon);

  try {
    let slug: string;
    const rawSlug = trimToNull(data.slug);
    if (rawSlug) {
      slug = slugify(rawSlug);
      if (!slug) {
        return NextResponse.json(
          { error: "Provided slug does not contain valid URL characters." },
          { status: 400 }
        );
      }
    } else {
      slug = await generateUniqueCategorySlug(nameEn ?? nameTr);
    }

    const created = await prisma.category.create({
      data: {
        slug,
        nameTr,
        nameAr,
        nameEn,
        icon,
        sortOrder,
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return NextResponse.json(
      {
        ...created,
        _count: {
          products: created._count.products,
          activeProducts: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to create category.");
  }
}
