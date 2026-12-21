-- CreateTable
CREATE TABLE "admin_users" (
    "id" SERIAL NOT NULL,
    "login" VARCHAR(80) NOT NULL,
    "username" VARCHAR(120) NOT NULL,
    "password" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_login_key" ON "admin_users"("login");
