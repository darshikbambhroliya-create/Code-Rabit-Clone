import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

import SignInContent from "@/features/auth/components/SignInContent";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Sign-In",
};

type SignInPageProps = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

const SignInPage = ({ searchParams }: SignInPageProps) => {
  return (
    <div className="flex items-center justify-center bg-muted/40 ">
      <Card className="w-full max-w-100 shadow-lg">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
          <CardDescription className="text-sm">
            Sign in to your account to continue.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Suspense
            fallback={
              <div className="flex justify-center py-4">
                <p className="text-sm text-muted-foreground">
                  <Spinner />
                </p>
              </div>
            }>
            <SignInContent searchParams={searchParams} />
          </Suspense>
        </CardContent>

        <CardFooter className="justify-center border-t pt-5">
          <p className="text-xs text-muted-foreground">
            Secure authentication powered by GitHub.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default SignInPage;
