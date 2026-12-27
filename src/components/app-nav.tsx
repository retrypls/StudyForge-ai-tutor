"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Compass,
  GraduationCap,
  LayoutDashboard,
  MessageCircle,
  PlusCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/worksheets/new", label: "New worksheet", icon: PlusCircle },
  { href: "/tutor", label: "Tutor", icon: MessageCircle },
  { href: "/undergrad", label: "Universities", icon: Compass },
  { href: "/progress", label: "Progress", icon: BarChart3 },
];

export function AppNav({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className={cn("flex gap-1", className ?? "flex-col")}>
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-primary/10 font-medium text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BrandMark() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2">
      <GraduationCap className="size-5 text-primary" aria-hidden="true" />
      <span className="font-display text-lg font-semibold">StudyForge</span>
    </Link>
  );
}
