ALTER TABLE "PurchaseInquiry"
  ADD COLUMN "shippingProvince" TEXT NOT NULL DEFAULT 'اصفهان',
  ADD COLUMN "shippingCity" TEXT NOT NULL DEFAULT 'اصفهان',
  ADD COLUMN "shippingAddressExtra" TEXT,
  ADD COLUMN "deliveryDate" TIMESTAMP(3);
