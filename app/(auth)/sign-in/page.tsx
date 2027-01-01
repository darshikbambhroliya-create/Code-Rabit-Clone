import { Spinner } from "@/components/ui/spinner";
import SignInContent from "@/features/auth/components/SignInContent";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Sign in · MergeStamp",
};

type SignInPageProps = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

const SignInPage = ({ searchParams }: SignInPageProps) => {
  return (
    <Suspense
      fallback={
        <div className="flex w-full max-w-md items-center justify-center rounded-xl border border-border bg-card/90 p-10 shadow-sm">
          <Spinner className="size-5" />
        </div>
      }
    >
      <SignInContent searchParams={searchParams} />
    </Suspense>
  );
};

export default SignInPage;
