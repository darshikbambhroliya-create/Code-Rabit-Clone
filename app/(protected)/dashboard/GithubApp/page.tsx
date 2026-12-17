import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/component/dashboardHeader";
import { getInstallationStatus } from "@/features/github/action/installation";
import { GithubConnectCard } from "@/features/github/components/GithubCard";
import { se } from "date-fns/locale";
import React from "react";

const GithubApp = async () => {
  const session = await requireAuth();
  const installation = await getInstallationStatus(session.user.id);
  return (
    <>
      <DashboardHeader title="GithubApp" description="Show repos" />
      <GithubConnectCard userId={session.user.id} installation={installation} />
    </>
  );
};

export default GithubApp;
