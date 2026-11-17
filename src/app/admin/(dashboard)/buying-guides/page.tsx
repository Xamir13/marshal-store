"use client";

import { ResourceManager } from "@/components/admin/resource-manager";
import { BUYING_GUIDES_CONFIG } from "@/components/admin/resource-configs";

export default function AdminBuyingGuidesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 lg:p-6">
      <ResourceManager {...BUYING_GUIDES_CONFIG} />
    </div>
  );
}
