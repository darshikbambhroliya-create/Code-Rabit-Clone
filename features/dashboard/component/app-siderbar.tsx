"use client";

import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  Settings,
  GitPullRequest,
  Folder,
  AppWindow,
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
  SidebarTrigger,
} from "@/components/ui/sidebar";

import { UserMenuWithSession } from "@/features/auth/components/user-menu";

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
  settings: {
    title: "Settings",
    url: "/dashboard/settings",
    icon: Settings,
  },
};

export function AppSidebar() {
  return (
    <Sidebar>
      <SidebarHeader className="border-b px-4 py-4">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="ChaiCodeReview"
            width={36}
            height={36}
            className="shrink-0 rounded-lg"
          />
          <span className="text-lg font-bold tracking-tight">
            ChaiCodeReview
          </span>
        </Link>
      </SidebarHeader>

      {/* Navigation */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="gap-10 pt-3">
              {Object.values(NavBar).map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton tooltip={item.title}>
                    <Link href={item.url}>
                      <item.icon className="size-5 shrink-0" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="border-t p-3">
        <UserMenuWithSession variant="profile" />
      </SidebarFooter>
    </Sidebar>
  );
}
