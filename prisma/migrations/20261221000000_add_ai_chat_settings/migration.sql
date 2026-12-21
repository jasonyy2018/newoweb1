-- CreateTable
CREATE TABLE IF NOT EXISTS "ai_chat_settings" (
    "id" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "mode" VARCHAR(20) NOT NULL DEFAULT 'embed',
    "baseUrl" VARCHAR(500) NOT NULL DEFAULT '',
    "embedToken" VARCHAR(200) NOT NULL DEFAULT '',
    "appId" VARCHAR(200) NOT NULL DEFAULT '',
    "apiKey" TEXT NOT NULL DEFAULT '',
    "title" VARCHAR(100) NOT NULL DEFAULT '葳澄简小助理',
    "subtitle" VARCHAR(200) NOT NULL DEFAULT 'WSAI 企业级智能问答',
    "welcomeMessage" TEXT NOT NULL DEFAULT '您好！我是您的专属 AI 客服，点击即可咨询解决方案与技术细节。',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_chat_settings_pkey" PRIMARY KEY ("id")
);
