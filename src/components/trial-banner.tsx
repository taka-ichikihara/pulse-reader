"use client";

import Link from "next/link";
import { Clock } from "lucide-react";

interface TrialBannerProps {
  trialEndsAt: string;
}

export function TrialBanner({ trialEndsAt }: TrialBannerProps) {
  const endsAt = new Date(trialEndsAt);
  const now = new Date();
  const diffMs = endsAt.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return null;

  const label = diffDays === 1 ? "1 dia restante" : `${diffDays} dias restantes`;

  return (
    <div className="w-full bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-2 flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-yellow-400">
        <Clock size={14} />
        Trial gratuito — <strong>{label}</strong> no seu período de teste
      </span>
      <Link
        href="/pricing"
        className="text-yellow-300 font-semibold hover:underline shrink-0"
      >
        Assinar agora →
      </Link>
    </div>
  );
}
