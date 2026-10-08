-- CreateTable
CREATE TABLE "AuthRevokedToken" (
    "id" TEXT NOT NULL,
    "jtiHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthRevokedToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AuthRevokedToken_jtiHash_key" ON "AuthRevokedToken"("jtiHash");

-- CreateIndex
CREATE INDEX "AuthRevokedToken_userId_revokedAt_idx" ON "AuthRevokedToken"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "AuthRevokedToken_expiresAt_idx" ON "AuthRevokedToken"("expiresAt");

-- AddForeignKey
ALTER TABLE "AuthRevokedToken" ADD CONSTRAINT "AuthRevokedToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
