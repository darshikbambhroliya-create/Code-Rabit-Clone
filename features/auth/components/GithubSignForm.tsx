"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { GithubLogo } from "phosphor-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { signWithGithub } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className="h-11 w-full gap-2.5 font-medium shadow-sm"
    >
      {pending ? (
        <>
          <Spinner className="size-4" />
          Redirecting to GitHub...
        </>
      ) : (
        <>
          <GithubLogo className="size-5" weight="fill" />
          Continue with GitHub
        </>
      )}
    </Button>
  );
}

type GithubSignInProps = {
  callbackUrl?: string;
};

export function GithubSignInForm({ callbackUrl }: GithubSignInProps) {
  return (
    <Card className="w-full max-w-md border-border/80 bg-card/95 shadow-xl shadow-primary/5 backdrop-blur-sm">
      <CardHeader className="items-center space-y-3 pb-4 text-center">
        <div className="flex size-14 items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-background shadow-sm">
          <Image
            src="/logo.png"
            alt="ChaiCodeReview"
            width={48}
            height={48}
            className="shrink-0"
          />
        </div>

        <div className="space-y-1">
          <CardTitle className="text-xl font-semibold tracking-tight">
            Sign in to ChaiCodeReview
          </CardTitle>
          <CardDescription className="text-sm">
            Get smart, context-aware AI reviews on every pull request.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <form action={signWithGithub}>
          {callbackUrl ? (
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
          ) : null}
          <SubmitButton />
        </form>

        <div className="space-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
            <span>Free to start — 2 repos &amp; 5 AI reviews/month</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-3.5 shrink-0 text-blue-500" />
            <span>Only repos you sync receive automatic reviews</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="size-3.5 shrink-0 text-purple-500" />
            <span>Secure GitHub OAuth — disconnect anytime</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/50 pt-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3" />
          Back to home
        </Link>
      </CardFooter>
    </Card>
  );
}
