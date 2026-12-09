"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search, SlidersHorizontal, Sparkles, TicketPlus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { requestAi } from "@/lib/ai-client";
import { useTickets } from "@/lib/store";
import type { TicketAnalysis, TicketCategory, TicketPriority } from "@/lib/types";

export default function TicketsPage() {
  const { tickets, createTicket, deleteTicket, loading, error } = useTickets();
  const { profile } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showForm, setShowForm] = useState(searchParams.get("new") === "1");
  const [status, setStatus] = useState("Todos");
  const [category, setCategory] = useState("Todas");
  const [search, setSearch] = useState("");

  const visible = tickets.filter((ticket) =>
    (status === "Todos" || ticket.status === status) &&
    (category === "Todas" || ticket.category === category) &&
    (`${ticket.title} ${ticket.requester} ${ticket.id}`.toLowerCase().includes(search.toLowerCase())),
  );

  const closeForm = () => {
    setShowForm(false);
    if (searchParams.has("new")) router.replace("/tickets", { scroll: false });
  };

  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">Soporte técnico</p><h1>Gestión de tickets</h1><p>{tickets.length} solicitudes registradas</p></div>
        <button className="primary-button" onClick={() => setShowForm(true)}><TicketPlus size={18} /> Crear ticket</button>
      </header>
      {error && <p className="data-error" role="alert">{error}</p>}
      <section className="toolbar">
        <label className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar ticket o solicitante" /></label>
        <label><SlidersHorizontal size={16} /><select value={status} onChange={(event) => setStatus(event.target.value)}><option>Todos</option><option>Abierto</option><option>En Progreso</option><option>Resuelto</option><option>Cerrado</option></select></label>
        <label><select value={category} onChange={(event) => setCategory(event.target.value)}><option>Todas</option><option>Hardware</option><option>Software</option><option>Red</option><option>Cuenta</option><option>Correo</option><option>Otro</option></select></label>
      </section>
      <section className="panel ticket-table">
        <div className="table-head"><span>Ticket</span><span>Solicitante</span><span>Categoría</span><span>Prioridad</span><span>Estado</span><span /></div>
        {loading && <p className="empty-state">Cargando tickets desde Supabase...</p>}
        {!loading && visible.map((ticket) => (
          <div className="table-row" key={ticket.id}>
            <Link href={`/tickets/${ticket.id}`} className="ticket-name"><strong>{ticket.title}</strong><small>{ticket.id}</small></Link>
            <span>{ticket.requester}</span>
            <span>{ticket.category}</span>
            <span className={`priority-label ${ticket.priority.toLowerCase()}`}><i />{ticket.priority}</span>
            <span className={`status status-${ticket.status.toLowerCase().replace(" ", "-")}`}>{ticket.status}</span>
            {profile?.role === "agente" && <button className="icon-button" disabled={ticket.status !== "Cerrado"} title={ticket.status === "Cerrado" ? "Eliminar ticket" : "Solo se pueden eliminar tickets cerrados"} onClick={() => void deleteTicket(ticket.id)}><Trash2 size={16} /></button>}
          </div>
        ))}
        {!loading && !visible.length && !error && <p className="empty-state">No se encontraron tickets con estos filtros.</p>}
      </section>
      {showForm && <TicketForm onClose={closeForm} onCreate={createTicket} formError={error} defaultRequester={profile?.full_name ?? ""} />}
    </div>
  );
}

type TicketDraft = {
  title: string;
  description: string;
  category: TicketCategory;
  assignee: string;
  requester: string;
  priority: TicketPriority;
};

function TicketForm({ onClose, onCreate, formError, defaultRequester }: { onClose: () => void; onCreate: (ticket: TicketDraft) => Promise<boolean>; formError: string; defaultRequester: string }) {
  const [form, setForm] = useState<TicketDraft>({ title: "", description: "", category: "Otro", assignee: "Mesa de ayuda", requester: defaultRequester, priority: "Media" });
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<TicketAnalysis | null>(null);
  const [aiError, setAiError] = useState("");
  const [saving, setSaving] = useState(false);
  const analyze = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      setAiError("Escribe el título y la descripción antes de analizar.");
      return;
    }
    setAnalyzing(true);
    setAiError("");
    setAiAnalysis(null);
    try {
      const result = await requestAi<TicketAnalysis>({
        action: "analyze",
        text: `Título: ${form.title.trim()}\nDescripción: ${form.description.trim()}`,
      });
      setForm((current) => ({ ...current, category: result.category, priority: result.priority }));
      setAiAnalysis(result);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "No se pudo analizar el ticket.");
    } finally {
      setAnalyzing(false);
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (await onCreate(form)) onClose();
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <header><div><p className="eyebrow">Nuevo reporte</p><h2>Crear ticket</h2></div><button type="button" className="modal-close" onClick={onClose}>×</button></header>
        <label>Nombre del solicitante<input required value={form.requester} onChange={(event) => setForm({ ...form, requester: event.target.value })} placeholder="Ej. Laura Martínez" /></label>
        <label>Título del problema<input required value={form.title} onChange={(event) => { setForm({ ...form, title: event.target.value }); setAiAnalysis(null); }} placeholder="Resume el problema" /></label>
        <label>Descripción<textarea required rows={4} value={form.description} onChange={(event) => { setForm({ ...form, description: event.target.value }); setAiAnalysis(null); }} placeholder="Explica qué ocurre, cuándo comenzó y qué mensaje ves" /></label>
        <button type="button" className="ai-button" onClick={analyze} disabled={analyzing}><Sparkles size={16} />{analyzing ? "Analizando..." : "Analizar con IA"}</button>
        {aiAnalysis && (
          <section className="ai-analysis" aria-live="polite">
            <div className="ai-analysis-heading">
              <Sparkles size={15} />
              <strong>Análisis de Gemini</strong>
              <span>{aiAnalysis.scope === "fuera_de_alcance" ? "Fuera del alcance técnico" : "Soporte Edu Labs"}</span>
            </div>
            <p><strong>Resumen:</strong> {aiAnalysis.summary}</p>
            <div className="ai-analysis-meta">
              <span>Sentimiento: {aiAnalysis.sentiment}</span>
              <span>Prioridad sugerida: {aiAnalysis.priority}</span>
            </div>
            <p><strong>Motivo:</strong> {aiAnalysis.priorityReason}</p>
            <div>
              <strong>Pasos sugeridos</strong>
              <ol>{aiAnalysis.recommendedActions.map((action, index) => <li key={`${index}-${action}`}>{action}</li>)}</ol>
            </div>
            <div className="ai-analysis-reply">
              <strong>Respuesta inicial sugerida</strong>
              <p>{aiAnalysis.suggestedReply}</p>
            </div>
          </section>
        )}
        {aiError && <small className="ai-error" role="alert">{aiError}</small>}
        <div className="form-grid">
          <label>Categoría<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as TicketCategory })}><option>Hardware</option><option>Software</option><option>Red</option><option>Cuenta</option><option>Correo</option><option>Otro</option></select></label>
          <label>Prioridad<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as TicketPriority })}><option>Baja</option><option>Media</option><option>Alta</option></select></label>
        </div>
        <label>Persona asignada<input required value={form.assignee} onChange={(event) => setForm({ ...form, assignee: event.target.value })} /></label>
        {formError && <small className="ai-error" role="alert">{formError}</small>}
        <footer><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button" type="submit" disabled={saving}>{saving ? "Guardando..." : "Crear ticket"}</button></footer>
      </form>
    </div>
  );
}
