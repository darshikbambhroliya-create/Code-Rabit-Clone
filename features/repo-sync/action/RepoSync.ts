'use server'

import { getServerSession } from "@/features/auth/actions"
import { SIGN_IN_PATH } from "@/features/auth/utils"
import { getUserInstallationId } from "@/features/github/action/installation"
import { redirect } from "next/navigation"
import { triggerRepoSync } from "../server/RepoSyncFunction"
import { cancelRepoSync } from "../server/repos"

export async function SyncRepoCodeBase(repoFullNmae:string , branch:string){
    const session = await  getServerSession()
    if(!session){
        redirect(SIGN_IN_PATH)
    }
    const InstallationId = await getUserInstallationId(session.user.id)

    if(!InstallationId){
        redirect("/dashboard/GithubApp")
    }
    await triggerRepoSync(InstallationId,repoFullNmae,branch) // create Namespace in PineconeDB
}
export async function CancelRepoSync(repoFullName: string) {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  const installationId = await getUserInstallationId(session.user.id);
  if (!installationId) {
    redirect("/dashboard/GithubApp");
  }

  await cancelRepoSync(installationId, repoFullName);
}