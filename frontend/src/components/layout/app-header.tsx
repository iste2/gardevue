import { FolderOpen, Globe, Heart, PersonStanding, Shirt, Sparkles } from "lucide-react"
import { NavLink } from "react-router"

import { ThemeToggle } from "./theme-toggle"
import { UserMenu } from "./user-menu"
import { MobileNav } from "./mobile-nav"

const navItems = [
  { icon: Shirt, label: "Kleiderschrank", to: "/wardrobe" },
  { icon: PersonStanding, label: "Models", to: "/models" },
  { icon: FolderOpen, label: "Collections", to: "/collections" },
  { icon: Heart, label: "Outfits", to: "/outfits" },
  { icon: Globe, label: "Entdecken", to: "/browse" },
  { icon: Sparkles, label: "Stilberater", to: "/stilberater" },
]

export function AppHeader() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <NavLink
          to="/wardrobe"
          className="text-lg font-semibold tracking-tight"
        >
          gardevue
        </NavLink>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`
              }
            >
              <item.icon className="size-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:flex">
            <ThemeToggle />
          </div>
          <div className="hidden md:flex">
            <UserMenu />
          </div>
          <MobileNav />
        </div>
      </div>
    </header>
  )
}
