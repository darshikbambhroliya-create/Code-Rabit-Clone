import { ModeToggle } from "@/components/ui/mode-toggle";
import { UserMenuWithSession } from "@/features/auth/components/user-menu";
import { Suspense } from "react";

function UserProfile() {
  return <UserMenuWithSession variant="compact" />;
}

export default function DashboardPage() {
  return (
    <div className="flex items-center justify-between p-5">
      <h1>Dashboard</h1>

      <div className="flex items-center gap-3">
        <ModeToggle />

        <Suspense
          fallback={
            <div className="size-9 animate-pulse rounded-full bg-muted" />
          }>
          <UserProfile />
        </Suspense>
      </div>
    </div>
  );
}
