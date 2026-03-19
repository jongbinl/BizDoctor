-- CreateTable
CREATE TABLE "daily_tracking_entries" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "entry_date" DATE NOT NULL,
    "revenue" DECIMAL(12,2),
    "lead_count" INTEGER,
    "sales_count" INTEGER,
    "visitor_count" INTEGER,
    "booked_calls_count" INTEGER,
    "ad_spend" DECIMAL(12,2),
    "blocker_note" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_tracking_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_tracking_entries_business_profile_id_entry_date_key" ON "daily_tracking_entries"("business_profile_id", "entry_date");

-- AddForeignKey
ALTER TABLE "daily_tracking_entries" ADD CONSTRAINT "daily_tracking_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_tracking_entries" ADD CONSTRAINT "daily_tracking_entries_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
