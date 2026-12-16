CREATE TABLE "login_lockout" (
    "email" TEXT NOT NULL,
    "connection" TEXT NOT NULL,
    "failed_count" INTEGER NOT NULL,
    "window_start" TIMESTAMPTZ NOT NULL,
    "locked_until" TIMESTAMPTZ,

    CONSTRAINT "login_lockout_pkey" PRIMARY KEY ("email","connection")
);
