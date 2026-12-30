"use client";

import React from "react";
import { Eye, ShieldCheck, Info, Crown } from "lucide-react";

type Variant = "readonly" | "backup" | "owner" | "info";

const STYLES: Record<Variant, { box: string; title: string; icon: typeof Eye }> = {
  readonly: {
    box: "border-amber-300 bg-amber-50 text-amber-950",
    title: "text-amber-900",
    icon: Eye,
  },
  backup: {
    box: "border-sky-300 bg-sky-50 text-sky-950",
    title: "text-sky-900",
    icon: ShieldCheck,
  },
  owner: {
    box: "border-emerald-300 bg-emerald-50 text-emerald-950",
    title: "text-emerald-900",
    icon: Crown,
  },
  info: {
    box: "border-slate-300 bg-slate-50 text-slate-900",
    title: "text-slate-900",
    icon: Info,
  },
};

export default function RoleNoticeBanner({
  variant,
  title,
  description,
}: {
  variant: Variant;
  title: string;
  description: string;
}) {
  const cfg = STYLES[variant];
  const Icon = cfg.icon;
  return (
    <div className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${cfg.box}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <div className={`font-extrabold ${cfg.title}`}>{title}</div>
        <div className="mt-0.5 text-xs leading-relaxed opacity-90">{description}</div>
      </div>
    </div>
  );
}
