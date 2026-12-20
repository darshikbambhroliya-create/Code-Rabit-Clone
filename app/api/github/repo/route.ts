import { getServerSession } from "@/features/auth/actions"
import { getUserInstallationId } from "@/features/github/action/installation"
import { getInstallationReposPage } from "@/features/repo-sync/server/repos"
import { getRepoSyncStatuses } from "@/features/repo-sync/server/RepoSyncFunction"
import { NextResponse } from "next/server"

export async function GET(req:Request){
    const session = await getServerSession()
    if(!session){
        return NextResponse.json({error:"UnAuthorization"},{status:401})
    }
    const installation_id = await getUserInstallationId(session.user.id)
    if(!installation_id){
        return NextResponse.json({error:"No Github Installation found"},{status:404})
    }
    const {searchParams} = new URL(req.url)

    const page = Math.max(1,Number(searchParams.get("page")??"1"))

    const data = await getInstallationReposPage(installation_id,page)

    const repoFullName  = data.repos.map((r)=>r.fullName)

    const syncStatus = await getRepoSyncStatuses(repoFullName)

    const repos =  data.repos.map((r)=>({
        ...r,
        syncStatus:syncStatus[r.fullName] ?? null
    }))

    return NextResponse.json({...data,repos})
}