export type SeoBreadcrumb = { name: string; url: string };
export type SeoListItem = {
  name: string;
  url: string;
  type?: "Product" | "Article" | "Thing";
};

export function createBreadcrumbListJsonLd(items: SeoBreadcrumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function createItemListJsonLd(items: SeoListItem[]) {
  return {
    "@type": "ItemList",
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": item.type ?? "Thing",
        name: item.name,
        url: item.url,
      },
    })),
  };
}

export function serializeJsonLd(value: unknown): string {
  const serialized = JSON.stringify(value) ?? "null";
  return serialized.replace(/</g, "\\u003c");
}
