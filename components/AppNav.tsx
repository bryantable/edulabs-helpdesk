"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, LogOut, MessageSquareText, TicketCheck } from "lucide-react";
import { useAuth } from "./AuthProvider";

const links = [
  { href: "/", label: "Inicio", icon: TicketCheck },
  { href: "/tickets", label: "Tickets", icon: TicketCheck },
  { href: "/chat", label: "Chat en vivo", icon: MessageSquareText },
];

export default function AppNav() {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();
  return (
    <aside className="app-sidebar">
      <Link href="/" className="brand" aria-label="Ir al inicio">
        <span className="brand-mark"><Bot size={20} /></span>
        <span>Edu Labs</span>
      </Link>
      <nav className="nav-list" aria-label="Navegación principal">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`nav-link ${pathname === href || (href !== "/" && pathname.startsWith(href)) ? "active" : ""}`}
          >
            <Icon size={18} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="agent-card">
        <span className="status-dot" />
        <div>
          <strong>{profile?.full_name || "Cuenta"}</strong>
          <small>{profile?.role === "agente" ? "Agente" : "Solicitante"}</small>
        </div>
        <button className="signout-button" onClick={() => { void signOut().catch((error: unknown) => console.error("Could not sign out:", error)); }} title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={16} /></button>
      </div>
    </aside>
  );
}
