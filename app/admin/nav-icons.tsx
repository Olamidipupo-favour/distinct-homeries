type IconProps = { width?: number; height?: number };

const S = {
 width: 20,
 height: 20,
 viewBox: "0 0 24 24",
 fill: "none",
 stroke: "currentColor",
 strokeWidth: 1.5,
 strokeLinecap: "round" as const,
 strokeLinejoin: "round" as const,
};

function GridIcon() {
 return (
  <svg {...S}>
   <rect x="3" y="3" width="7" height="7" rx="1" />
   <rect x="14" y="3" width="7" height="7" rx="1" />
   <rect x="3" y="14" width="7" height="7" rx="1" />
   <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
 );
}

function ListIcon() {
 return (
  <svg {...S}>
   <line x1="9" y1="6" x2="20" y2="6" />
   <line x1="9" y1="12" x2="20" y2="12" />
   <line x1="9" y1="18" x2="20" y2="18" />
   <circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" />
   <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
   <circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" />
  </svg>
 );
}

function TableIcon() {
 return (
  <svg {...S}>
   <rect x="3" y="5" width="18" height="14" rx="1" />
   <line x1="3" y1="10" x2="21" y2="10" />
   <line x1="9" y1="3" x2="9" y2="10" />
   <line x1="15" y1="3" x2="15" y2="10" />
   <line x1="9" y1="15" x2="9" y2="21" />
   <line x1="15" y1="15" x2="15" y2="21" />
  </svg>
 );
}

function ClockIcon() {
 return (
  <svg {...S}>
   <circle cx="12" cy="12" r="9" />
   <line x1="12" y1="7" x2="12" y2="12" />
   <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
 );
}

function ClipboardIcon() {
 return (
  <svg {...S}>
   <rect x="5" y="4" width="14" height="17" rx="2" />
   <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
   <line x1="9" y1="12" x2="15" y2="12" />
   <path d="M9 16l2 2 4-4" />
  </svg>
 );
}

function ScaleIcon() {
 return (
  <svg {...S}>
   <line x1="12" y1="4" x2="12" y2="20" />
   <line x1="5" y1="9" x2="19" y2="15" />
   <line x1="5" y1="15" x2="19" y2="9" />
  </svg>
 );
}

function TagIcon() {
 return (
  <svg {...S}>
   <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.83z" />
   <circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
  </svg>
 );
}

function SlidersIcon() {
 return (
  <svg {...S}>
   <line x1="4" y1="7" x2="20" y2="7" />
   <line x1="4" y1="17" x2="20" y2="17" />
   <circle cx="9" cy="7" r="1.5" fill="currentColor" stroke="none" />
   <circle cx="15" cy="17" r="1.5" fill="currentColor" stroke="none" />
  </svg>
 );
}

function BarsIcon() {
 return (
  <svg {...S}>
   <line x1="5" y1="19" x2="19" y2="19" />
   <line x1="8" y1="12" x2="8" y2="19" />
   <line x1="14" y1="6" x2="14" y2="19" />
  </svg>
 );
}

function UsersIcon() {
 return (
  <svg {...S}>
   <circle cx="9" cy="8" r="3.5" />
   <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
   <circle cx="17" cy="10" r="2.5" />
   <path d="M16 17c2.3.5 4 2.2 4 5" />
  </svg>
 );
}

function PinIcon() {
 return (
  <svg {...S}>
   <path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10Z" />
   <circle cx="12" cy="11" r="2.5" />
  </svg>
 );
}

export type NavIconName = "grid" | "list" | "table" | "clock" | "clipboard" | "scale" | "tag" | "sliders" | "bars" | "users" | "pin";

export function NavIcon({ name }: { name: NavIconName }) {
 switch (name) {
  case "grid": return <GridIcon />;
  case "list": return <ListIcon />;
  case "table": return <TableIcon />;
  case "clock": return <ClockIcon />;
  case "clipboard": return <ClipboardIcon />;
  case "scale": return <ScaleIcon />;
  case "tag": return <TagIcon />;
  case "sliders": return <SlidersIcon />;
  case "bars": return <BarsIcon />;
  case "users": return <UsersIcon />;
  case "pin": return <PinIcon />;
 }
}
