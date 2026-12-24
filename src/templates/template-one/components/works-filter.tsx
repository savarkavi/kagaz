"use client";

import { cn } from "@/lib/utils";

interface WorksFilterProps {
  categories: readonly string[];
  activeCategory: string;
  onCategoryChange: (category: string) => void;
}

const WorksFilter = ({
  categories,
  activeCategory,
  onCategoryChange,
}: WorksFilterProps) => {
  return (
    <div className="flex justify-center">
      <div
        role="group"
        aria-label="Filter works by category"
        className="inline-flex flex-wrap items-center justify-center gap-8 border-b border-white/40 px-6 pb-3 sm:gap-16"
      >
        {categories.map((category) => {
          const isActive = activeCategory === category;

          return (
            <button
              key={category}
              type="button"
              aria-pressed={isActive}
              onClick={() => onCategoryChange(category)}
              className={cn(
                "text-sm tracking-[0.04em] capitalize transition-colors duration-200",
                isActive ? "text-white" : "text-white/45 hover:text-white/80",
              )}
            >
              {category}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default WorksFilter;
