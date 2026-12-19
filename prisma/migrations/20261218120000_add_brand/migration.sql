-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "brandId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "shopifyId" TEXT,
    "syncError" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Brand_shop_idx" ON "Brand"("shop");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_shop_brandId_key" ON "Brand"("shop", "brandId");
