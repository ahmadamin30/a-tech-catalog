"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { StorefrontProduct } from "@/types/catalog";

const CART_STORAGE_KEY = "atech_cart";

export interface RawCartItem {
  product: StorefrontProduct;
  quantity: number;
}

export interface CartItemWithPricing {
  product: StorefrontProduct;
  quantity: number;
  isWholesaleApplied: boolean;
  appliedUnitPrice: number;
  lineRetailTotal: number;
  lineSubtotal: number;
  itemSavings: number;
  unitsNeededForWholesale: number;
  potentialExtraSavings: number;
}

interface CartContextValue {
  items: CartItemWithPricing[];
  totalItems: number;
  totalAmount: number;
  totalSavings: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: StorefrontProduct, qty?: number) => void;
  updateQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function isValidRawCartItem(entry: unknown): entry is RawCartItem {
  if (!entry || typeof entry !== "object") return false;
  const candidate = entry as Partial<RawCartItem>;
  return (
    typeof candidate.quantity === "number" &&
    Number.isInteger(candidate.quantity) &&
    candidate.quantity >= 1 &&
    Boolean(candidate.product) &&
    typeof candidate.product?.id === "string" &&
    typeof candidate.product?.retailPrice === "number" &&
    typeof candidate.product?.wholesalePrice === "number" &&
    typeof candidate.product?.minWholesaleQty === "number"
  );
}

export function computeCartItemPricing(item: RawCartItem): CartItemWithPricing {
  const { product, quantity } = item;
  const isWholesaleApplied = quantity >= product.minWholesaleQty;
  const appliedUnitPrice = isWholesaleApplied
    ? product.wholesalePrice
    : product.retailPrice;
  const lineRetailTotal = product.retailPrice * quantity;
  const lineSubtotal = appliedUnitPrice * quantity;
  const unitDiscount = Math.max(0, product.retailPrice - product.wholesalePrice);

  const itemSavings = isWholesaleApplied ? unitDiscount * quantity : 0;
  const unitsNeededForWholesale = isWholesaleApplied
    ? 0
    : Math.max(0, product.minWholesaleQty - quantity);
  const potentialExtraSavings = isWholesaleApplied
    ? 0
    : unitDiscount * product.minWholesaleQty;

  return {
    product,
    quantity,
    isWholesaleApplied,
    appliedUnitPrice,
    lineRetailTotal,
    lineSubtotal,
    itemSavings,
    unitsNeededForWholesale,
    potentialExtraSavings,
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [rawItems, setRawItems] = useState<RawCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Hydrate persisted cart from localStorage after mount
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isValidRawCartItem);
          if (valid.length > 0) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setRawItems(valid);
          }
        }
      }
    } catch {
      // Ignore malformed localStorage state
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist cart changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(rawItems));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [rawItems, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((product: StorefrontProduct, qty = 1) => {
    if (!product.inStock) return;
    const safeQty = Math.max(1, Math.min(999, Math.floor(qty)));

    setRawItems((prev) => {
      const existingIndex = prev.findIndex((entry) => entry.product.id === product.id);
      if (existingIndex === -1) {
        return [...prev, { product, quantity: safeQty }];
      }

      return prev.map((entry, idx) =>
        idx === existingIndex
          ? {
              product,
              quantity: Math.min(999, entry.quantity + safeQty),
            }
          : entry
      );
    });
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    const safeQty = Math.floor(qty);
    if (safeQty <= 0) {
      setRawItems((prev) => prev.filter((entry) => entry.product.id !== productId));
      return;
    }

    setRawItems((prev) =>
      prev.map((entry) =>
        entry.product.id === productId
          ? { ...entry, quantity: Math.min(999, safeQty) }
          : entry
      )
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setRawItems((prev) => prev.filter((entry) => entry.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setRawItems([]);
  }, []);

  const items = useMemo(
    () => rawItems.map(computeCartItemPricing),
    [rawItems]
  );

  const { totalItems, totalAmount, totalSavings } = useMemo(() => {
    return items.reduce(
      (acc, item) => ({
        totalItems: acc.totalItems + item.quantity,
        totalAmount: acc.totalAmount + item.lineSubtotal,
        totalSavings: acc.totalSavings + item.itemSavings,
      }),
      { totalItems: 0, totalAmount: 0, totalSavings: 0 }
    );
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      totalAmount,
      totalSavings,
      isOpen,
      openCart,
      closeCart,
      addItem,
      updateQty,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalItems,
      totalAmount,
      totalSavings,
      isOpen,
      openCart,
      closeCart,
      addItem,
      updateQty,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
