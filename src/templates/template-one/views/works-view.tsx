"use client";

import type { PortfolioData } from "@/types/portfolio";
import { useState } from "react";
import WorksFilter from "../components/works-filter";
import WorksList from "../components/works-list";

interface WorksViewProps {
  data: PortfolioData;
}

const WorksView = ({ data }: WorksViewProps) => {
  const [activeCategory, setActiveCategory] = useState("all");

  const uniqueCategories = Array.from(
    new Set(
      data.artworks
        .map((art) => art.category?.trim().toLowerCase())
        .filter((cat): cat is string => Boolean(cat)),
    ),
  );

  const showFilter = uniqueCategories.length > 0;
  const categories = ["all", ...uniqueCategories];

  return (
    <main className="w-full px-6 pt-36 pb-24 sm:px-8 sm:pt-44">
      {showFilter && (
        <WorksFilter
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />
      )}
      <WorksList
        data={data}
        activeCategory={showFilter ? activeCategory : "all"}
      />
    </main>
  );
};

export default WorksView;
