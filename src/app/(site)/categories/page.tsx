import type { Metadata } from "next";
import Link from "next/link";
import { createElement } from "react";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { toFaDigits } from "@/lib/format";
import { getCategoryIcon, getCategoryTileClasses } from "@/components/site/category-icons";
import { EmptyState } from "@/components/shop/empty-state";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "دسته‌بندی‌ها",
  description:
    "دسته‌بندی‌های فروشگاه بلو هوم؛ انواع یخچال، ماشین لباسشویی، کولر گازی و لوازم آشپزخانه را بررسی کنید و برای اطلاع از قیمت و موجودی تماس بگیرید.",
  alternates: { canonical: "/categories" },
};

interface CategoryNode {
  id: string;
  slug: string;
  title: string;
  icon: string | null;
  _count: { products: number };
}

interface GroupNode extends CategoryNode {
  children: CategoryNode[];
}

async function loadCategoryGroups(): Promise<GroupNode[]> {
  return db.category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: {
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      },
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
}

/** Alternating icon tile: blue for even positions, red for odd (1st blue, 2nd red...). */
function IconTile({ icon, positionIndex, size }: { icon: string | null; positionIndex: number; size: "sm" | "lg" }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110",
        getCategoryTileClasses(positionIndex),
        size === "lg" ? "size-12" : "size-11"
      )}
    >
      {createElement(getCategoryIcon(icon), {
        className: size === "lg" ? "size-6" : "size-5",
        "aria-hidden": true,
      })}
    </span>
  );
}

export default async function CategoriesPage() {
  const groups = await loadCategoryGroups();
  const groupsWithChildren = groups.filter((group) => group.children.length > 0);
  const standalone = groups.filter((group) => group.children.length === 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header className="mb-6 space-y-2">
        <h1 className="text-page-title">دسته‌بندی‌ها</h1>
        <p className="text-helper">
          کالای مورد نیاز خود را از میان دسته‌بندی‌های فروشگاه بلو هوم پیدا کنید؛ هر دسته شامل
          محصولات فعال با استعلام قیمت تلفنی است.
        </p>
      </header>

      {groups.length === 0 ? (
        <EmptyState
          title="دسته‌بندی‌ای ثبت نشده است"
          description="دسته‌بندی‌های فروشگاه به‌زودی از پنل مدیریت اضافه می‌شوند."
        />
      ) : (
        <div className="space-y-8 sm:space-y-10">
          {groupsWithChildren.map((group, groupIndex) => (
            <section key={group.id} aria-label={`دسته‌بندی ${group.title}`} className="space-y-4">
              {/* Group heading — links to the group page (shows all descendant products) */}
              <Link
                href={`/categories/${group.slug}`}
                className="group flex min-w-0 items-center gap-3 rounded-xl py-1 hover:text-primary"
                aria-label={`مشاهده همه محصولات دسته ${group.title}`}
              >
                <IconTile icon={group.icon} positionIndex={groupIndex} size="sm" />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-lg font-bold">
                    {group.title}
                    <ChevronLeft className="size-4 shrink-0" aria-hidden />
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {toFaDigits(group.children.length)} زیردسته • {toFaDigits(group._count.products)} محصول
                  </span>
                </span>
              </Link>

              {/* Leaf category cards — blue/red rhythm continues across sections */}
              <CategoryCardGrid categories={group.children} startIndex={leafStartIndex(groupsWithChildren, groupIndex)} />
            </section>
          ))}

          {standalone.length > 0 && (
            <section aria-label="سایر دسته‌بندی‌ها" className="space-y-4">
              <h2 className="text-lg font-bold">سایر دسته‌بندی‌ها</h2>
              <CategoryCardGrid categories={standalone} startIndex={0} />
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/** Running offset so the blue/red alternation follows the exact display order. */
function leafStartIndex(groups: GroupNode[], groupIndex: number): number {
  let index = 0;
  for (let i = 0; i < groupIndex; i += 1) index += groups[i].children.length;
  return index;
}

function CategoryCardGrid({ categories, startIndex }: { categories: CategoryNode[]; startIndex: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {categories.map((category, i) => (
        <CategoryCard key={category.id} category={category} positionIndex={startIndex + i} />
      ))}
    </div>
  );
}

function CategoryCard({ category, positionIndex }: { category: CategoryNode; positionIndex: number }) {
  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group flex min-h-[104px] min-w-0 flex-col items-center justify-center gap-2.5 rounded-xl border bg-card p-4 text-center shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
      aria-label={`مشاهده محصولات دسته ${category.title}`}
    >
      <IconTile icon={category.icon} positionIndex={positionIndex} size="lg" />
      <span className="min-w-0 text-sm font-bold leading-6 [overflow-wrap:anywhere] group-hover:text-primary">
        {category.title}
      </span>
      <span className="min-w-0 text-caption text-muted-foreground">
        {toFaDigits(category._count.products)} محصول فعال
      </span>
    </Link>
  );
}
