CREATE TABLE "FeedSnapshot" (
    "key" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FeedSnapshot_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "JobRun" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    CONSTRAINT "JobRun_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FeedSnapshot_resource_fetchedAt_idx" ON "FeedSnapshot"("resource", "fetchedAt");
CREATE INDEX "JobRun_name_startedAt_idx" ON "JobRun"("name", "startedAt");
