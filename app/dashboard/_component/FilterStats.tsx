'use client';

interface Filter {
  key: string;
  label: string;
  color: string;
}

interface FilterStatsProps {
  filters: Filter[];
  stats?: Record<string, number>;
  activeFilter: string;
  onFilterChange: (key: string) => void;
}

export default function FilterStats({ filters, stats, activeFilter, onFilterChange }: FilterStatsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="group">
      {filters.map((filter) => {
        const count = stats?.[filter.key];
        const isActive = activeFilter === filter.key;
        return (
          <button
            type="button"
            key={filter.key}
            aria-pressed={isActive}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              isActive
                ? "bg-orange-500 text-white"
                : "border border-gray-200 bg-white text-gray-600 hover:border-orange-300 hover:text-orange-600"
            }`}
            onClick={() => onFilterChange(filter.key)}
          >
            <span>{filter.label}</span>
            {count !== undefined && <span className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${isActive ? "bg-white/20 text-white" : `bg-gray-100 ${filter.color}`}`}>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
