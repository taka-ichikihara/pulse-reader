const config: Record<string, { label: string; className: string }> = {
  active:    { label: "Ativo",        className: "bg-green-500/15 text-green-400 border-green-500/30" },
  trialing:  { label: "Trial",        className: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  past_due:  { label: "Inadimplente", className: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30" },
  canceled:  { label: "Cancelado",    className: "bg-red-500/15 text-red-400 border-red-500/30" },
  paused:    { label: "Pausado",      className: "bg-gray-500/15 text-gray-400 border-gray-500/30" },
};

export function StatusBadge({ status }: { status: string }) {
  const { label, className } = config[status] ?? config.paused;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${className}`}>
      {label}
    </span>
  );
}
