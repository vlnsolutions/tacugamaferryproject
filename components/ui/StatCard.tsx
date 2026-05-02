import React from "react";

interface StatCardProps {
  label: string;
  value: string;
  description?: string;
  color?: "violet" | "yellow" | "red" | "green";
}

const colorMap = {
  violet: "bg-violet-50 text-violet-600",
  yellow: "bg-yellow-50 text-yellow-600",
  red: "bg-red-50 text-red-600",
  green: "bg-green-50 text-green-600",
};

export default function StatCard({
  label,
  value,
  description,
  color = "violet",
}: StatCardProps) {
  return (
    <div
      className={`w-full max-w-[260px] min-w-[180px] flex flex-col items-center justify-center rounded-xl p-6 shadow-sm ${colorMap[color]}`}
    >
      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</span>
      <span className="text-2xl font-bold truncate w-full text-center" title={value}>
        {value}
      </span>
      {description && <span className="text-xs text-gray-400 mt-1">{description}</span>}
    </div>
  );
}

