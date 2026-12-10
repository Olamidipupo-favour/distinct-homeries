import Image from "next/image";

export function Logo({ className = "" }: { className?: string }) {
 return (
  <span className={`flex items-center gap-2 ${className}`}>
   <Image src="/dh.jpg" alt="Distinct Homeries" width={32} height={32} priority className="h-8 w-8 rounded-lg" />
   <span className="text-sm font-semibold tracking-tight">Distinct Homeries</span>
  </span>
 );
}
