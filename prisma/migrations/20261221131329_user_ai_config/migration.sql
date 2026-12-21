-- CreateTable
CREATE TABLE "user_ai_config" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "thinkingPower" TEXT NOT NULL DEFAULT 'medium',
    "baseUrl" TEXT,
    "encryptedApiKey" TEXT NOT NULL,
    "apiKeyHint" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_ai_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_ai_config_userId_key" ON "user_ai_config"("userId");

-- AddForeignKey
ALTER TABLE "user_ai_config" ADD CONSTRAINT "user_ai_config_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
