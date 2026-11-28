"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/home", label: "Home", icon: "🏠" },
  { href: "/discover", label: "Discover", icon: "🔥" },
];

export default function BottomTabBar() {
  const pathname = usePathname();
  return (
    <nav className="flex border-t border-gray-800 bg-gray-950 safe-area-pb">
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex-1 flex flex-col items-center justify-center py-3 gap-0.5 transition-colors ${
              active ? "text-rose-400" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <span className="text-2xl leading-none">{tab.icon}</span>
            <span className="text-xs font-medium">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
