-- CreateTable
CREATE TABLE "product_edit_history" (
    "id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "admin_user_id" INTEGER NOT NULL,
    "previous_name" VARCHAR(120) NOT NULL,
    "previous_description" TEXT NOT NULL,
    "previous_price" DECIMAL(10,2) NOT NULL,
    "new_name" VARCHAR(120) NOT NULL,
    "new_description" TEXT NOT NULL,
    "new_price" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_edit_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_edit_history_product_id_idx" ON "product_edit_history"("product_id");

-- AddForeignKey
ALTER TABLE "product_edit_history" ADD CONSTRAINT "product_edit_history_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_edit_history" ADD CONSTRAINT "product_edit_history_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
