export interface StorefrontCategory {
  id: string;
  slug: string;
  nameTr: string;
  nameAr: string | null;
  nameEn: string | null;
  icon: string | null;
  sortOrder: number;
  _count: {
    products: number;
    activeProducts: number;
  };
}

export interface StorefrontProductCategory {
  id: string;
  slug: string;
  nameTr: string;
  nameAr: string | null;
  nameEn: string | null;
  icon: string | null;
}

export interface StorefrontProduct {
  id: string;
  sku: string | null;
  nameTr: string;
  nameAr: string | null;
  nameEn: string | null;
  descriptionTr: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  compatibleModels: string | null;
  imageUrl: string;
  retailPrice: number;
  wholesalePrice: number;
  minWholesaleQty: number;
  inStock: boolean;
  featured: boolean;
  categoryId: string;
  category: StorefrontProductCategory;
}

export interface StorefrontSettings {
  id: string;
  storeName: string;
  whatsappNumber: string;
  currencySymbol: string;
}
