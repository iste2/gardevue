import { useEffect, useState } from "react"
import { useAtomValue } from "jotai"
import { FolderOpen, Globe, LogOut, Menu, PersonStanding, Shirt, Sparkles } from "lucide-react"
import { NavLink, useLocation } from "react-router"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useAuth } from "@/hooks/use-auth"
import { currentUserAtom } from "@/store/auth"
import { ThemeToggle } from "./theme-toggle"

const navItems = [
  { icon: Shirt, label: "Kleiderschrank", to: "/wardrobe" },
  { icon: PersonStanding, label: "Models", to: "/models" },
  { icon: FolderOpen, label: "Collections", to: "/collections" },
  { icon: Globe, label: "Entdecken", to: "/browse" },
  { icon: Sparkles, label: "Stilberater", to: "/stilberater" },
]

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const user = useAtomValue(currentUserAtom)
  const { logout } = useAuth()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={() => setOpen(true)}
        aria-label="Menu öffnen"
      >
        <Menu className="size-5" />
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72">
          <SheetHeader>
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>

          <nav className="flex flex-col gap-1 px-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  }`
                }
              >
                <item.icon className="size-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto flex flex-col gap-3 px-4 pb-4">
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Farbschema</span>
              <ThemeToggle />
            </div>
            <Separator />
            <div className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                {user?.name?.[0]?.toUpperCase() ?? "?"}
              </span>
              <div className="flex-1 truncate">
                <p className="truncate text-sm font-medium">
                  {user?.name ?? "User"}
                </p>
                {user?.email && (
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={logout}
            >
              <LogOut className="mr-2 size-4" />
              Logout
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
