"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, ClipboardList, BarChart3, Settings } from "lucide-react";
import clsx from "clsx";

const links = [
  { href: "/",        label: "Capture",  icon: Camera },
  { href: "/history", label: "History",  icon: ClipboardList },
  { href: "/meters",  label: "Meters",   icon: BarChart3 },
  { href: "/settings",label: "Settings", icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bg-white border-t border-gray-100 shadow-lg safe-area-inset-bottom">
      <div className="flex">
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link key={href} href={href}
              className={clsx("flex flex-col items-center justify-center flex-1 py-2 gap-0.5 text-xs font-medium transition-colors",
                active ? "text-teal-600" : "text-gray-400 hover:text-gray-600"
              )}>
              <Icon size={20} strokeWidth={active ? 2 : 1.5} />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
