import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareText, PhoneCall } from "lucide-react";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { REQUEST_STATUS } from "@/lib/types";
import { faDateTime, toFaDigits } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shop/empty-state";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "درخواست‌های من",
};

const CONTACT_METHOD_LABELS: Record<string, string> = {
  PHONE: "تماس تلفنی",
  MESSAGING_APP: "پیام‌رسان",
};

function statusOf(status: string) {
  return REQUEST_STATUS[status] ?? REQUEST_STATUS.NEW;
}

/** Customer requests: purchase inquiries + contact requests. */
export default async function RequestsPage() {
  const user = await requirePageUser("/account/requests");

  const [inquiries, contactRequests] = await Promise.all([
    db.purchaseInquiry.findMany({
      where: { userId: user.id },
      include: { items: { orderBy: { id: "asc" } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.contactRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <div>
      <h2 className="mb-4 text-base font-bold">درخواست‌های من</h2>
      <Tabs defaultValue="inquiries">
        <TabsList className="h-auto w-full flex-wrap sm:w-auto">
          <TabsTrigger value="inquiries" className="min-h-9 px-4">
            درخواست‌های خرید ({toFaDigits(inquiries.length)})
          </TabsTrigger>
          <TabsTrigger value="contacts" className="min-h-9 px-4">
            درخواست‌های تماس ({toFaDigits(contactRequests.length)})
          </TabsTrigger>
        </TabsList>

        {/* Purchase inquiries */}
        <TabsContent value="inquiries" className="mt-4 space-y-4">
          {inquiries.length === 0 ? (
            <EmptyState
              title="درخواست خریدی ثبت نشده است"
              description="محصولات را به سبد خرید اضافه کنید و درخواست خرید خود را ثبت کنید تا برای اعلام قیمت با شما تماس بگیریم."
              action={
                <Button asChild>
                  <Link href="/products">مشاهده محصولات</Link>
                </Button>
              }
            />
          ) : (
            inquiries.map((inquiry) => {
              const status = statusOf(inquiry.status);
              return (
                <Card key={inquiry.id}>
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="text-sm font-bold">
                          {inquiry.code}
                        </span>
                        <Badge className={cn(status.className, "hover:bg-transparent")}>
                          {status.label}
                        </Badge>
                      </div>
                      <span className="text-helper">{faDateTime(inquiry.createdAt)}</span>
                    </div>

                    <Separator className="my-4" />

                    <ul className="space-y-2">
                      {inquiry.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 py-2 text-sm"
                        >
                          <span className="line-clamp-1">{item.productTitle}</span>
                          <span className="shrink-0 font-medium text-muted-foreground">
                            {toFaDigits(item.quantity)} عدد
                          </span>
                        </li>
                      ))}
                    </ul>

                    {inquiry.note && (
                      <p className="mt-3 rounded-lg bg-muted p-3 text-sm leading-6 text-muted-foreground">
                        <span className="font-bold text-foreground">توضیحات شما: </span>
                        {inquiry.note}
                      </p>
                    )}

                    {inquiry.sellerNote && (
                      <div className="mt-3 rounded-lg bg-brand-blue-soft p-3">
                        <p className="text-sm font-bold text-accent-foreground">
                          پاسخ فروشگاه
                        </p>
                        <p className="mt-1 text-sm leading-6 text-accent-foreground">
                          {inquiry.sellerNote}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        {/* Contact requests */}
        <TabsContent value="contacts" className="mt-4 space-y-4">
          {contactRequests.length === 0 ? (
            <EmptyState
              title="درخواست تماسی ثبت نشده است"
              description="از طریق فرم تماس با فروشگاه، سؤال یا درخواست خود را ارسال کنید تا کارشناسان ما پاسخ دهند."
              action={
                <Button asChild>
                  <Link href="/contact">تماس با فروشگاه</Link>
                </Button>
              }
            />
          ) : (
            contactRequests.map((request) => {
              const status = statusOf(request.status);
              const methodLabel =
                CONTACT_METHOD_LABELS[request.contactMethod] ?? CONTACT_METHOD_LABELS.PHONE;
              return (
                <Card key={request.id}>
                  <CardContent className="space-y-3 p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold">{request.subject}</h3>
                        <Badge className={cn(status.className, "hover:bg-transparent")}>
                          {status.label}
                        </Badge>
                      </div>
                      <span className="text-helper">{faDateTime(request.createdAt)}</span>
                    </div>

                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption">
                      <span>
                        {request.firstName} {request.lastName}
                      </span>
                      <span dir="ltr" className="font-medium text-muted-foreground">
                        {request.phone}
                      </span>
                    </p>

                    <p className="text-sm leading-6 text-muted-foreground">
                      {request.message}
                    </p>

                    {request.sellerReply ? (
                      <div className="rounded-lg bg-brand-blue-soft p-3">
                        <p className="text-sm font-bold text-accent-foreground">پاسخ فروشگاه</p>
                        <p className="mt-1 whitespace-pre-line text-sm leading-7 text-accent-foreground">{request.sellerReply}</p>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      {request.productTitle && (
                        <Badge variant="outline" className="font-normal">
                          مرتبط با: {request.productTitle}
                        </Badge>
                      )}
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {request.contactMethod === "MESSAGING_APP" ? (
                          <MessageSquareText className="size-3.5" aria-hidden />
                        ) : (
                          <PhoneCall className="size-3.5" aria-hidden />
                        )}
                        {methodLabel}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
