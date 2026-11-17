"use client";

import { ResourceManager } from "@/components/admin/resource-manager";
import { STORIES_CONFIG } from "@/components/admin/resource-configs";

export default function AdminStoriesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 lg:p-6">
      <ResourceManager {...STORIES_CONFIG} />
    </div>
  );
}
