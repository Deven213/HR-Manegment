import { Link, useLocation } from "react-router-dom";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import {
  LayoutDashboard, Users, CalendarDays, DollarSign, Package,
  FolderKanban, FileText, BarChart3, Settings, LogOut, ChevronLeft, ChevronRight, Bell, MessageCircle, Zap, UserCircle, LifeBuoy, Clock, CalendarHeart, TrendingUp, Timer, UserPlus, GraduationCap, PartyPopper
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "My Portal", path: "/my-portal", icon: UserCircle, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Employees", path: "/employees", icon: Users, roles: ["super_admin", "hr", "manager"] },
  { label: "Attendance", path: "/attendance", icon: Clock, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Leave", path: "/leave", icon: CalendarDays, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Payroll", path: "/payroll", icon: DollarSign, roles: ["super_admin", "hr"] },
  { label: "Assets", path: "/assets", icon: Package, roles: ["super_admin", "hr", "employee"] },
  { label: "Projects", path: "/projects", icon: FolderKanban, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Timesheets", path: "/timesheets", icon: Timer, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Documents", path: "/documents", icon: FileText, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Reports", path: "/reports", icon: BarChart3, roles: ["super_admin", "hr"] },
  { label: "Performance", path: "/performance", icon: TrendingUp, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "HR Assistant", path: "/chat", icon: MessageCircle, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Rule Engine", path: "/rules", icon: Zap, roles: ["super_admin", "hr"] },
  { label: "Helpdesk", path: "/helpdesk", icon: LifeBuoy, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Events", path: "/events", icon: CalendarHeart, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Recruitment", path: "/recruitment", icon: UserPlus, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Learning", path: "/lms", icon: GraduationCap, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Holidays", path: "/holidays", icon: PartyPopper, roles: ["super_admin", "hr", "manager", "employee", "director"] },
  { label: "Settings", path: "/settings", icon: Settings, roles: ["super_admin"] },
];

export default function AppSidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (!user) return null;

  const filteredNav = navItems.filter((item) => item.roles.includes(user.role));

  const roleLabel: Record<UserRole, string> = {
    super_admin: "Super Admin",
    hr: "HR Manager",
    manager: "Manager",
    employee: "Employee",
    director: "Director",
  };

  return (
    <aside
      className={cn(
        "h-screen flex flex-col transition-all duration-300 relative flex-shrink-0",
        collapsed ? "w-[72px]" : "w-64"
      )}
      style={{ background: "hsl(var(--sidebar-bg))" }}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 gap-3 border-b" style={{ borderColor: "hsl(var(--sidebar-border))" }}>
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <span className="text-primary-foreground font-bold text-sm">HR</span>
        </div>
        {!collapsed && <span className="font-bold text-lg" style={{ color: "hsl(var(--sidebar-fg))" }}>HRFlow</span>}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {filteredNav.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn("sidebar-link", active && "active")}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="p-3 border-t" style={{ borderColor: "hsl(var(--sidebar-border))" }}>
        {!collapsed && (
          <div className="px-3 py-2 mb-2">
            <p className="text-sm font-medium truncate" style={{ color: "hsl(var(--sidebar-fg))" }}>{user.name}</p>
            <p className="text-xs opacity-60" style={{ color: "hsl(var(--sidebar-fg))" }}>{roleLabel[user.role]}</p>
          </div>
        )}
        <button
          onClick={logout}
          className="sidebar-link w-full justify-start hover:!text-destructive"
          title={collapsed ? "Logout" : undefined}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full border bg-card flex items-center justify-center shadow-sm hover:shadow-md transition-shadow"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>
    </aside>
  );
}
