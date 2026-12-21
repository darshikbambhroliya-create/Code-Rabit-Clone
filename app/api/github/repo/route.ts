import { NextResponse } from "next/server";
import { getServerSession } from "@/features/auth/actions";
import { getUserInstallationId } from "@/features/github/action/installation";
import { getVectorQuotaSummary } from "@/features/repo-sync/server/quota";
import { getInstallationReposPage } from "@/features/repo-sync/server/repos";
import { prisma } from "@/utils/db";

export async function GET(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "UnAuthorization" }, { status: 401 });
  }

  const installation_id = await getUserInstallationId(session.user.id);
  if (!installation_id) {
    return NextResponse.json(
      { error: "No Github Installation found" },
      { status: 404 }
    );
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));

  const [data, quota] = await Promise.all([
    getInstallationReposPage(installation_id, page),
    getVectorQuotaSummary(installation_id),
  ]);

  const repoFullNames = data.repos.map((r) => r.fullName);
  const syncRows =
    repoFullNames.length > 0
      ? await prisma.repoSync.findMany({
          where: {
            installationId: installation_id,
            repoFullName: { in: repoFullNames },
          },
          select: { repoFullName: true, status: true, chunkCount: true },
        })
      : [];

  const syncByRepo = new Map(
    syncRows.map((row) => [
      row.repoFullName,
      { status: row.status, chunkCount: row.chunkCount },
    ])
  );

  const repos = data.repos.map((r) => {
    const sync = syncByRepo.get(r.fullName);
    return {
      ...r,
      syncStatus: sync?.status ?? null,
      chunkCount: sync?.chunkCount ?? 0,
    };
  });

  return NextResponse.json({ ...data, repos, quota });
}
