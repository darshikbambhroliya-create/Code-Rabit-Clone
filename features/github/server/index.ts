"use server";

import { SIGN_IN_PATH } from "@/features/auth/utils";
import { NavBar } from "@/features/dashboard/component/app-siderbar";
import { redirect } from "next/navigation";
import { deleteInstallation } from "../action/installation";
import { getServerSession } from "@/features/auth/actions";

export async function disconnectGithubApp() {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }
  await deleteInstallation(session.user.id);
  redirect("/dashboard/GithubApp");
}
