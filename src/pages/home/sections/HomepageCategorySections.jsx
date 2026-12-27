import React from "react";
import { useQuery } from "@tanstack/react-query";
import useFlashSaleStatus from "../../../hooks/useFlashSaleStatus";
import { ProductGridSection } from "./popularProducts/PopularProducts";

const API_BASE = String(import.meta.env.VITE_APP_SERVER_URL || "http://localhost:5000/")
  .replace(/\/+$/, "");

export default function HomepageCategorySections() {
  const { campaignActive } = useFlashSaleStatus();
  const { data = [] } = useQuery({
    queryKey: ["homepage-category-sections"],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/api/categories/homepage/sections`);
      if (!response.ok) throw new Error("Unable to load homepage sections");
      const sections = await response.json();
      return Array.isArray(sections) ? sections : [];
    },
    staleTime: 30_000,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: "always",
    retry: 1,
  });

  // An empty/failed new section must never prevent the existing homepage rendering.
  if (!data.length) return null;
  return (
    <div>
      {data.filter((section) =>
        section._id && section.name && Array.isArray(section.products) && section.products.length
      ).map((section) => (
        <div key={section._id} className="mt-5">
          <ProductGridSection
            title={section.name}
            viewMoreTo={`/category/${encodeURIComponent(section.name)}`}
            products={section.products}
            campaignActive={campaignActive}
            headerVariant="category"
          />
        </div>
      ))}
    </div>
  );
}
