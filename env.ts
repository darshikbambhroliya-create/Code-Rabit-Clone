import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Server-only environment variables (never exposed to browser code).
   * Accessing these from a "use client" component will throw an error.
   */
  server: {
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),

    // Database
    DATABASE_URL: z.string().min(1),

    // Better Auth
    BETTER_AUTH_SECRET: z.string().min(1),
    BETTER_AUTH_URL: z.url(),

    // GitHub App & OAuth
    GITHUB_KEY: z.string().min(1),
    GITHUB_SECRET: z.string().min(1),
    GITHUB_WEBHOOK_SECRET: z.string().min(1),
    GITHUB_APP: z.string().min(1),
    GITHUB_APP_NAME: z.string().min(1).optional(),
    GITHUB_PRIVATE_KEY: z.string().min(1),

    // Pinecone
    PINECONE_API_KEY: z.string().min(1),
    PINECONE_INDEX: z.string().min(1),

    // AI / BYOK (optional — users bring their own key)
    RAPIDROUTER_API_KEY: z.string().min(1).optional(),
    AI_KEY_ENCRYPTION_SECRET: z.string().min(1).optional(),

    // Inngest (blocks accidental INNGEST_DEV=1 on Vercel production!)
    INNGEST_DEV: z
      .enum(["0", "1"])
      .optional()
      .refine(
        (value) => !(process.env.VERCEL_ENV === "production" && value === "1"),
        {
          message:
            "INNGEST_DEV=1 must not be set in Vercel production. Delete it from Vercel Environment Variables.",
        }
      ),
    INNGEST_EVENT_KEY: z.string().min(1).optional(),
    INNGEST_SIGNING_KEY: z.string().min(1).optional(),

    // Owner Admin Dashboard (comma-separated emails allowed to access /dashboard/admin)
    ADMIN_EMAILS: z.string().min(1).optional(),
  },

  /**
   * Client-side environment variables (must start with NEXT_PUBLIC_).
   */
  client: {
    NEXT_PUBLIC_GITHUB_URL: z.url().optional(),
  },

  /**
   * Next.js requires client env vars to be destructured explicitly.
   */
  experimental__runtimeEnv: {
    NEXT_PUBLIC_GITHUB_URL: process.env.NEXT_PUBLIC_GITHUB_URL,
  },

  // Treat empty strings ("") as undefined so optional vars don't fail validation
  emptyStringAsUndefined: true,
  skipValidation: Boolean(process.env.SKIP_ENV_VALIDATION),
});
