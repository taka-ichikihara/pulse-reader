interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  accent?: "green" | "blue" | "yellow" | "red" | "default";
}

const accentMap = {
  green: "text-green-400",
  blue: "text-blue-400",
  yellow: "text-yellow-400",
  red: "text-red-400",
  default: "text-white",
};

export function MetricCard({ title, value, subtitle, accent = "default" }: MetricCardProps) {
  return (
    <div className="bg-[#141414] border border-white/10 rounded-2xl p-6">
      <p className="text-gray-400 text-sm mb-2">{title}</p>
      <p className={`text-3xl font-bold ${accentMap[accent]}`}>{value}</p>
      {subtitle && <p className="text-gray-500 text-xs mt-1">{subtitle}</p>}
    </div>
  );
}
