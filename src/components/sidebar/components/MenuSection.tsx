import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MenuSectionProps } from "../types";
import { useNewVacanciesCount } from "@/hooks/useNewVacanciesCount";

export function MenuSection({ title, items, collapsed, onNavigate, showTitle = true }: MenuSectionProps) {
  const vagasCount = useNewVacanciesCount();
  const { pathname } = useLocation();

  if (items.length === 0) return null;

  return (
    <section aria-label={title || "Outros"} className="mb-3 space-y-1">
      {!collapsed && showTitle && (
        <h2 className="px-4 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</h2>
      )}
      {items.map((item) => {
        const sharedClass = cn(
          "group mx-2 flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          collapsed && "justify-center px-2"
        );

        if (item.external) {
          return (
            <a key={item.path} href={item.path} target="_blank" rel="noopener noreferrer"
              onClick={() => onNavigate?.()} aria-label={collapsed ? item.text : undefined}
              className={cn(sharedClass, "text-foreground/75 hover:bg-muted hover:text-foreground")}>
              <item.icon size={18} aria-hidden="true" className="shrink-0" />
              {!collapsed && <span className="min-w-0 flex-1 truncate">{item.text}</span>}
            </a>
          );
        }

        const hasChildren = Boolean(item.children?.length);
        const isGroupActive = hasChildren && item.children!.some((child) =>
          child.path === "/professional" ? pathname === child.path : pathname.startsWith(child.path)
        );

        return (
          <div key={item.path}>
            <NavLink to={item.path} onClick={() => onNavigate?.()}
              aria-label={collapsed ? item.text : undefined}
              className={({ isActive }) => cn(sharedClass,
                isActive || isGroupActive
                  ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                  : "text-foreground/75 hover:bg-muted hover:text-foreground"
              )}>
              <item.icon size={18} aria-hidden="true" className="shrink-0" />
              {!collapsed && <span className="min-w-0 flex-1 truncate">{item.text}</span>}
              {!collapsed && hasChildren && <ChevronDown size={15} aria-hidden="true" className="shrink-0" />}
              {item.path === "/vagas" && vagasCount > 0 && (
                <span className={cn("flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground", collapsed && "absolute right-1 top-1")}>
                  {vagasCount > 99 ? "99+" : vagasCount}
                </span>
              )}
            </NavLink>
            {hasChildren && !collapsed && (
              <div className="ml-6 mt-1 space-y-1 border-l border-border pl-3" aria-label="Opções do perfil profissional">
                {item.children!.map((child) => (
                  <NavLink key={child.path} to={child.path} end={child.path === "/professional"}
                    onClick={() => onNavigate?.()}
                    className={({ isActive }) => cn(
                      "flex min-h-9 items-center gap-2 rounded-md px-3 py-2 text-xs transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                      isActive ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}>
                    <child.icon size={15} aria-hidden="true" className="shrink-0" />
                    <span className="min-w-0 truncate">{child.text}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}