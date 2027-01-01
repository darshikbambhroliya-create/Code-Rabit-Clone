"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AppWindow,
  Clock,
  Folder,
  GitPullRequest,
  LayoutDashboard,
  Settings,
  ShieldCheck,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

import { UserMenuWithSession } from "@/features/auth/components/user-menu";
import { cn } from "@/lib/utils";

export const NavBar = {
  overview: {
    title: "Overview",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  githubApp: {
    title: "GitHub App",
    url: "/dashboard/GithubApp",
    icon: AppWindow,
  },
  repositories: {
    title: "Repositories",
    url: "/dashboard/Repos",
    icon: Folder,
  },
  pullRequests: {
    title: "Pull Requests",
    url: "/dashboard/PullRequests",
    icon: GitPullRequest,
  },
  history: {
    title: "History",
    url: "/dashboard/history",
    icon: Clock,
  },
  settings: {
    title: "Settings",
    url: "/dashboard/settings",
    icon: Settings,
  },
};

export function AppSidebar({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const isAdminActive = pathname.startsWith("/dashboard/admin");

  return (
    <Sidebar className="border-r border-sidebar-border/80">
      <SidebarHeader className="border-b border-sidebar-border/70 px-4 py-3.5">
        <Link href="/dashboard" className="group flex items-center gap-3">
          <div className="overflow-hidden rounded-lg border border-border/60 bg-background shadow-xs transition-transform group-hover:scale-105">
            <Image
              src="/mergestamp-logo.png"
              alt="MergeStamp"
              width={32}
              height={32}
              className="shrink-0"
            />
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-semibold tracking-tight">
              MergeStamp
            </span>
            <span className="rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
              AI
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
            Workspace
          </SidebarGroupLabel>

          <SidebarGroupContent className="mt-2">
            <SidebarMenu className="gap-1">
              {Object.values(NavBar).map((item) => {
                const isActive =
                  item.url === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.url);

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      render={<Link href={item.url} />}
                      className={cn(
                        "h-9 rounded-lg px-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:text-primary-foreground"
                          : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                      )}
                    >
                      <item.icon
                        className={cn(
                          "size-4 shrink-0",
                          isActive
                            ? "text-primary-foreground"
                            : "text-muted-foreground"
                        )}
                      />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin ? (
          <SidebarGroup className="mt-4">
            <SidebarGroupLabel className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              Owner
            </SidebarGroupLabel>

            <SidebarGroupContent className="mt-2">
              <SidebarMenu className="gap-1">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={isAdminActive}
                    tooltip="Admin"
                    render={<Link href="/dashboard/admin" />}
                    className={cn(
                      "h-9 rounded-lg px-2.5 text-sm font-medium transition-colors",
                      isAdminActive
                        ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:text-primary-foreground"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                    )}
                  >
                    <ShieldCheck
                      className={cn(
                        "size-4 shrink-0",
                        isAdminActive
                          ? "text-primary-foreground"
                          : "text-muted-foreground"
                      )}
                    />
                    <span>Admin</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/70 p-2.5">
        <UserMenuWithSession variant="profile" className="w-full justify-start" />
      </SidebarFooter>
    </Sidebar>
  );
}
