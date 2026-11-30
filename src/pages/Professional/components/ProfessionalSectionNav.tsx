import { NavLink } from "react-router-dom";
import { Stamp, UserRound } from "lucide-react";

const sections = [
  { to: "/professional", label: "Dados profissionais", icon: UserRound, end: true },
  { to: "/professional/carimbo-digital", label: "Carimbo digital", icon: Stamp, end: false },
];

export function ProfessionalSectionNav() {
  return (
    <nav
      aria-label="Seções do perfil profissional"
      className="mb-5 flex flex-wrap gap-2 border-b border-border pb-3"
    >
      {sections.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            [
              "inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium",
              "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            ].join(" ")
          }
        >
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
