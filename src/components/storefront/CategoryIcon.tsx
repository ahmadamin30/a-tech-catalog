"use client";

import {
  Battery,
  BatteryCharging,
  Cable,
  Cpu,
  Grid2x2,
  Headphones,
  Layers,
  MonitorSmartphone,
  Package,
  Plug,
  Shield,
  Smartphone,
  Sparkles,
  Speaker,
  Star,
  Tablet,
  Tag,
  Watch,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Shield,
  Smartphone,
  Zap,
  Cable,
  Headphones,
  MonitorSmartphone,
  Layers,
  BatteryCharging,
  Battery,
  Cpu,
  Grid2x2,
  Package,
  Plug,
  Sparkles,
  Speaker,
  Star,
  Tablet,
  Tag,
  Watch,
  Wifi,
  Wrench,
};

interface CategoryIconProps {
  name?: string | null;
  className?: string;
}

export function CategoryIcon({ name, className = "h-4 w-4" }: CategoryIconProps) {
  const IconComponent = (name && ICON_MAP[name]) || Package;
  return <IconComponent className={className} aria-hidden="true" />;
}
