import { GithubSignInForm } from "@/features/auth/components/GithubSignForm";

type Props = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

export default async function SignInContent({ searchParams }: Props) {
  const { callbackUrl } = await searchParams;

  return <GithubSignInForm callbackUrl={callbackUrl} />;
}
