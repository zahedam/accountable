import { Building, DollarSign, LayoutDashboard, Users, type LucideProps } from "lucide-react";
import { NavLink } from "react-router-dom";

/** Three columns of different heights, as in mockup A. */
function PipelineIcon({ size = 18, ...props }: LucideProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="3" width="5" height="18" rx="1" />
      <rect x="10" y="3" width="5" height="12" rx="1" />
      <rect x="17" y="3" width="4" height="8" rx="1" />
    </svg>
  );
}

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/pipeline", label: "Pipeline", icon: PipelineIcon, end: false },
  { to: "/deals", label: "Deals", icon: DollarSign, end: false },
  { to: "/contacts", label: "Contacts", icon: Users, end: false },
  { to: "/organizations", label: "Organizations", icon: Building, end: false },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-inner">
      <div className="wordmark">
        <span className="logo" aria-hidden="true">
          A
        </span>
        Accountable
      </div>
      <nav aria-label="Main" style={{ display: "flex", flexDirection: "column" }}>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      </div>
    </aside>
  );
}
