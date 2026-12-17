import { getServerSession } from "@/features/auth/actions";
import { NavBar } from "@/features/dashboard/component/app-siderbar";
import { saveInstallation } from "@/features/github/action/installation";
import { redirect } from "next/navigation";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const installation_id = searchParams.get("installation_id");
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }
  if (installation_id) {
    await saveInstallation(session.user.id, Number(installation_id));
  }
  redirect("/dashboard/GithubApp");
}
