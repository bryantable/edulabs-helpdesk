"use client";

import Link from "next/link";
import { ArrowRight, Clock3, Inbox, MessageSquareText, Sparkles, TicketCheck } from "lucide-react";
import { useTickets } from "@/lib/store";

export default function Home() {
  const { tickets, loading, error } = useTickets();
  const open = tickets.filter((ticket) => ticket.status === "Abierto").length;
  const progress = tickets.filter((ticket) => ticket.status === "En Progreso").length;
  const resolved = tickets.filter((ticket) => ticket.status === "Resuelto").length;

  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">Centro de soporte</p><h1>Buenos días</h1><p>Resumen operativo de atención técnica.</p></div>
        <Link className="primary-button" href="/tickets?new=1"><TicketCheck size={18} /> Nuevo ticket</Link>
      </header>
      <section className="stats-grid" aria-label="Resumen de tickets">
        <Stat icon={<Inbox />} label="Abiertos" value={open} tone="blue" />
        <Stat icon={<Clock3 />} label="En progreso" value={progress} tone="amber" />
        <Stat icon={<TicketCheck />} label="Resueltos" value={resolved} tone="green" />
        <Stat icon={<Sparkles />} label="Total" value={tickets.length} tone="purple" />
      </section>
      {error && <p className="data-error" role="alert">{error}</p>}
      <section className="dashboard-grid">
        <div className="panel">
          <div className="panel-heading">
            <div><p className="eyebrow">Actividad reciente</p><h2>Tickets prioritarios</h2></div>
            <Link href="/tickets">Ver todos <ArrowRight size={15} /></Link>
          </div>
          <div className="ticket-preview">
            {loading && <p className="empty-state">Cargando datos desde Supabase...</p>}
            {!loading && tickets.slice(0, 5).map((ticket) => (
              <Link href={`/tickets/${ticket.id}`} className="ticket-row" key={ticket.id}>
                <span className={`priority-dot ${ticket.priority.toLowerCase()}`} />
                <div><strong>{ticket.title}</strong><small>{ticket.category} · {ticket.requester}</small></div>
                <span className={`status status-${ticket.status.toLowerCase().replace(" ", "-")}`}>{ticket.status}</span>
              </Link>
            ))}
            {!loading && !tickets.length && !error && <p className="empty-state">No hay tickets registrados.</p>}
          </div>
        </div>
        <aside className="panel quick-actions">
          <p className="eyebrow">Acciones rápidas</p><h2>Atención inmediata</h2>
          <Link href="/chat" className="action-card">
            <span><MessageSquareText /></span><div><strong>Chat en vivo</strong><small>Atender conversación</small></div><ArrowRight size={16} />
          </Link>
          <Link href="/tickets?new=1" className="action-card">
            <span><Sparkles /></span><div><strong>Crear con IA</strong><small>Sugerir categoría y prioridad</small></div><ArrowRight size={16} />
          </Link>
        </aside>
      </section>
    </div>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></article>;
}
