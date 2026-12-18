import { inngest } from "@/app/inngest/client";
import { processTask } from "@/app/inngest/functions";
import { ReviewPrRequest } from "@/features/review/review-pr";
import { serve } from "inngest/next";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [processTask,ReviewPrRequest],
});
