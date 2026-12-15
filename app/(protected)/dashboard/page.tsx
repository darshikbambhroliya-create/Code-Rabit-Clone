import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { auth } from "@/utils/auth";
import { headers } from "next/headers";
import { Suspense } from "react";

async function UserProfile() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return (
    <Avatar>
      <AvatarImage
        src={session?.user.image ?? ""}
        alt={session?.user.name ?? "User"}
      />
      <AvatarFallback>{session?.user.name?.charAt(0) ?? "U"}</AvatarFallback>
    </Avatar>
  );
}

const DashBoardPage = async () => {
  return (
    <div className="flex items-center justify-between p-5">
      <h1>Dashboard</h1>

      <div className="flex items-center gap-3">
        <ModeToggle />
        <Suspense
          fallback={
            <div className="flex justify-center py-4">
              <p className="text-sm text-muted-foreground">
                Loading Profile...
              </p>
            </div>
          }>
          <UserProfile />
        </Suspense>
      </div>
    </div>
  );
};

export default DashBoardPage;
