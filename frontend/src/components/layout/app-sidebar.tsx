import { useAtomValue } from "jotai"
import { FolderOpen, Globe, LogOut, Shirt } from "lucide-react"
import { NavLink } from "react-router"

import { useAuth } from "@/hooks/use-auth"
import { currentUserAtom } from "@/store/auth"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const navItems = [
  { icon: Shirt, label: "Kleiderschrank", to: "/wardrobe" },
  { icon: FolderOpen, label: "Collections", to: "/collections" },
  { icon: Globe, label: "Entdecken", to: "/browse" },
]

export function AppSidebar() {
  const user = useAtomValue(currentUserAtom)
  const { logout } = useAuth()

  return (
    <Sidebar>
      <SidebarHeader>
        <span className="px-2 text-lg font-semibold">gardevue</span>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        isActive ? "font-semibold" : ""
                      }
                    >
                      <item.icon className="size-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton>
                  <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-medium">
                    {user?.name?.[0]?.toUpperCase() ?? "?"}
                  </span>
                  <span className="truncate">
                    {user?.name ?? user?.email ?? "User"}
                  </span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-48">
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
