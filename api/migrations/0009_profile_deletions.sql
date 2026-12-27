-- CreateTable
CREATE TABLE "profile_deletions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "profileId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "requestedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sessionIds" JSONB NOT NULL DEFAULT '[]',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" DATETIME,
    "hiddenAt" DATETIME,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "profile_deletions_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "profile_deletions_projectId_profileId_idx" ON "profile_deletions"("projectId", "profileId");

-- CreateIndex
CREATE INDEX "profile_deletions_status_requestedAt_idx" ON "profile_deletions"("status", "requestedAt");


-- One waiting request per person: requests that arrive together share it.
-- A partial index Prisma cannot describe (see HAND_WRITTEN_INDEXES in
-- scripts/new-migration.ts, which keeps later diffs from dropping it).
CREATE UNIQUE INDEX "profile_deletions_one_pending" ON "profile_deletions"("projectId", "profileId") WHERE "status" = 'pending';
