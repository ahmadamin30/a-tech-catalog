import type { OrderStatus } from "@/lib/api-utils";

export interface AdminOrderLog {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerNote: string | null;
  itemsJson: string;
  totalAmount: number;
  totalSavings: number;
  language: string;
  status: OrderStatus | string;
  createdAt: string;
}

export interface ParsedOrderItem {
  productId?: string;
  sku?: string | null;
  name?: string;
  nameTr?: string;
  quantity?: number;
  qty?: number;
  tier?: "retail" | "wholesale" | string;
  unitPrice?: number;
  retailPrice?: number;
  wholesalePrice?: number;
  subtotal?: number;
  savings?: number;
}
