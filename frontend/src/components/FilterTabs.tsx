type FilterOption = { value: string; label: string; count?: number };

type FilterTabsProps = {
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
};

export function FilterTabs({ label, options, value, onChange }: FilterTabsProps) {
  return (
    <div className="filter-tabs" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value || "all"}
          type="button"
          className="filter-tab"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && <span className="filter-count">{option.count.toLocaleString("en-US")}</span>}
        </button>
      ))}
    </div>
  );
}
