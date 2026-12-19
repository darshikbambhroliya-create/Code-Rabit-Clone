import { inngest } from "@/app/inngest/client";
import { ReviewPrRequest } from "@/features/review/review-pr";
import { serve } from "inngest/next";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [ReviewPrRequest],
});
