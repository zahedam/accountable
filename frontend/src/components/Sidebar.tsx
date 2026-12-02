import { Building2, DollarSign, Kanban, LayoutDashboard, Users } from "lucide-react";
import { NavLink } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/pipeline", label: "Pipeline", icon: Kanban, end: false },
  { to: "/deals", label: "Deals", icon: DollarSign, end: false },
  { to: "/contacts", label: "Contacts", icon: Users, end: false },
  { to: "/organizations", label: "Organizations", icon: Building2, end: false },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="wordmark">
        <span className="logo" aria-hidden="true">
          A
        </span>
        Accountable
      </div>
      <nav aria-label="Main" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
