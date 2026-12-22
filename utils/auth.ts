import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db";
import { nextCookies } from "better-auth/next-js";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  trustedOrigins:[
   "https://mergestamp.vercel.app",
  ],
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // Cache signed session cookie for 5 min to avoid hitting DB on every navigation
    },
  },
  socialProviders: {
    github: {
      clientId: (process.env.GITHUB_KEY as string) ?? "Hello",
      clientSecret: (process.env.GITHUB_SECRET as string) ?? "Hello",
      mapProfileToUser:async(profile)=>({email:profile.email ?? `${profile.id}@users.noreply.github.com`})

    },
  },
  plugins: [nextCookies()],
});
