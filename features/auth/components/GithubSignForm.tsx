"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FolderCode } from "lucide-react";
import { useFormStatus } from "react-dom";
import { signWithGithub } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  let label = "Github";
  let buttonIcon = <FolderCode />;
  if (pending) {
    label = "redirecting Github";
    buttonIcon = <Spinner />;
  }
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {label}
      {buttonIcon}
    </Button>
  );
}
type GithubSignInProps = {
  callbackUrl?: string;
};

export function GithubSignInForm({ callbackUrl }: GithubSignInProps) {
  return (
    <form action={signWithGithub}>
      {callbackUrl ? (
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
      ) : null}
      <SubmitButton />
    </form>
  );
}
