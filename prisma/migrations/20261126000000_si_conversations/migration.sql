-- GeoNaija SI persistent conversations. Purely additive: creates two new tables, touches nothing that exists.

CREATE TABLE "si_conversations" (
    "id" TEXT NOT NULL,
    "ownerKey" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "si_conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "si_messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "blocks" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "si_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "si_conversations_ownerKey_updatedAt_idx" ON "si_conversations"("ownerKey", "updatedAt");
CREATE INDEX "si_conversations_ownerKey_activity_updatedAt_idx" ON "si_conversations"("ownerKey", "activity", "updatedAt");
CREATE INDEX "si_messages_conversationId_createdAt_idx" ON "si_messages"("conversationId", "createdAt");

ALTER TABLE "si_messages" ADD CONSTRAINT "si_messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "si_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
