import type { NavIconName } from "./nav-icons";

export const NAV_ITEMS: { href: string; label: string; roles: string[]; icon: NavIconName }[] = [
 { href: "/admin", label: "Dashboard", roles: ["owner", "manager"], icon: "grid" },
 { href: "/admin/menu", label: "Menu", roles: ["owner", "manager"], icon: "list" },
 { href: "/admin/tables", label: "Tables", roles: ["owner", "manager"], icon: "table" },
 { href: "/admin/audit", label: "Audit", roles: ["owner", "manager"], icon: "clipboard" },
 { href: "/admin/reports", label: "Reports", roles: ["owner", "manager"], icon: "scale" },
 { href: "/admin/promos", label: "Promos", roles: ["owner", "manager"], icon: "tag" },
 { href: "/admin/ml", label: "ML", roles: ["owner"], icon: "bars" },
 { href: "/admin/locations", label: "Locations", roles: ["owner", "manager"], icon: "pin" },
];
