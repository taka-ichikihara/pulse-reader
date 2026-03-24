import Link from "next/link";
import { Clock } from "lucide-react";

interface TrialBannerProps {
  daysLeft: number;
}

export function TrialBanner({ daysLeft }: TrialBannerProps) {
  if (daysLeft <= 0) return null;

  const label = daysLeft === 1 ? "1 dia restante" : `${daysLeft} dias restantes`;

  return (
    <div className="sticky top-0 z-40 w-full bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-2 flex items-center justify-between text-sm">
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
