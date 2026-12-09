import { StorefrontClient } from "@/components/storefront/StorefrontClient";
import { prisma } from "@/lib/prisma";
import type {
  StorefrontCategory,
  StorefrontProduct,
  StorefrontSettings,
} from "@/types/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settingsRow, categoriesRows, activeCounts, productsRows] =
    await Promise.all([
      prisma.storeSettings.findUnique({
        where: { id: "default" },
        select: {
          id: true,
          storeName: true,
          whatsappNumber: true,
          currencySymbol: true,
        },
      }),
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
      prisma.product.findMany({
        include: {
          category: {
            select: {
              id: true,
              slug: true,
              nameTr: true,
              nameAr: true,
              nameEn: true,
              icon: true,
            },
          },
        },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      }),
    ]);

  const activeCountMap = new Map(
    activeCounts.map((entry) => [entry.categoryId, entry._count._all])
  );

  const initialSettings: StorefrontSettings = settingsRow ?? {
    id: "default",
    storeName: "A Tech",
    whatsappNumber: "905320001453",
    currencySymbol: "₺",
  };

  const initialCategories: StorefrontCategory[] = categoriesRows.map(
    (category) => ({
      id: category.id,
      slug: category.slug,
      nameTr: category.nameTr,
      nameAr: category.nameAr,
      nameEn: category.nameEn,
      icon: category.icon,
      sortOrder: category.sortOrder,
      _count: {
        products: category._count.products,
        activeProducts: activeCountMap.get(category.id) ?? 0,
      },
    })
  );

  const initialProducts: StorefrontProduct[] = productsRows.map((product) => ({
    id: product.id,
    sku: product.sku,
    nameTr: product.nameTr,
    nameAr: product.nameAr,
    nameEn: product.nameEn,
    descriptionTr: product.descriptionTr,
    descriptionAr: product.descriptionAr,
    descriptionEn: product.descriptionEn,
    compatibleModels: product.compatibleModels,
    imageUrl: product.imageUrl,
    retailPrice: product.retailPrice,
    wholesalePrice: product.wholesalePrice,
    minWholesaleQty: product.minWholesaleQty,
    inStock: product.inStock,
    featured: product.featured,
    categoryId: product.categoryId,
    category: product.category,
  }));

  return (
    <StorefrontClient
      initialSettings={initialSettings}
      initialCategories={initialCategories}
      initialProducts={initialProducts}
    />
  );
}
