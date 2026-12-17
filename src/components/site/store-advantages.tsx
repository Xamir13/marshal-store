import { BookOpenCheck, Headset, PackageSearch, PhoneCall } from "lucide-react";

const ADVANTAGES = [
  {
    icon: PackageSearch,
    title: "کشف آسان محصولات",
    description: "دسته‌بندی‌های منظم و جستجوی دقیق برای یافتن سریع کالای مورد نظر شما.",
  },
  {
    icon: PhoneCall,
    title: "ارتباط راحت با فروشگاه",
    description: "ثبت درخواست تماس و استعلام قیمت از طریق سایت یا تماس مستقیم با فروشگاه.",
  },
  {
    icon: BookOpenCheck,
    title: "اطلاعات و راهنمای محصول",
    description: "مشخصات فنی، امکانات و راهنمای خرید کوتاه برای انتخاب درست و آگاهانه.",
  },
  {
    icon: Headset,
    title: "پشتیبانی قابل اتکا",
    description: "تیم فروش بلو هوم پاسخ‌گوی سؤالات شما پیش و پس از انتخاب محصول است.",
  },
];

export function StoreAdvantages() {
  return (
    <section aria-label="مزایای فروشگاه بلو هوم">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADVANTAGES.map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-md"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary">
              <item.icon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-bold">{item.title}</span>
              <span className="mt-1 block text-helper leading-6">{item.description}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
