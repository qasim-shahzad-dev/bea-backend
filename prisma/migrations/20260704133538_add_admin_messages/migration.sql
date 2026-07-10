-- CreateTable
CREATE TABLE "admin_messages" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT,
    "delivery_channel" TEXT NOT NULL,
    "created_by_admin_id" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_messages_target_type_idx" ON "admin_messages"("target_type");

-- CreateIndex
CREATE INDEX "admin_messages_created_by_admin_id_idx" ON "admin_messages"("created_by_admin_id");
