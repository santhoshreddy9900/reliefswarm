import {
  LayoutDashboard,
  TriangleAlert,
  Map as MapIcon,
  Package,
  Building2,
  Truck,
  ClipboardList,
  Sparkles,
  BarChart3,
  Settings,
} from "lucide-react";

export const NAV_SECTIONS = [
  {
    label: "Operations",
    items: [
      { label: "Overview", to: "/", icon: LayoutDashboard },
      { label: "Disaster Management", to: "/disasters", icon: TriangleAlert },
      { label: "Live Emergency Map", to: "/map", icon: MapIcon },
      { label: "Relief Orders", to: "/orders", icon: ClipboardList },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Supply Inventory", to: "/inventory", icon: Package },
      { label: "Suppliers", to: "/suppliers", icon: Building2 },
      { label: "Vehicle Management", to: "/vehicles", icon: Truck },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { label: "AI Command Centre", to: "/command-centre", icon: Sparkles },
      { label: "Reports & Analytics", to: "/reports", icon: BarChart3 },
      { label: "Settings", to: "/settings", icon: Settings },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);