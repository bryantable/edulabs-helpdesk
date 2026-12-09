"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Bot, Clock3, Send, Trash2 } from "lucide-react";
import { useTickets } from "@/lib/store";
import { NEXT_TICKET_STATUS, type TicketStatus } from "@/lib/types";
import { requestAi } from "@/lib/ai-client";
import { useAuth } from "@/components/AuthProvider";

export default function TicketDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { tickets, history, updateStatus, deleteTicket, loading, error } = useTickets();
  const { profile } = useAuth();
  const ticket = tickets.find((item) => item.id === params.id);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerQuestion, setAnswerQuestion] = useState("");
  const [assistantError, setAssistantError] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);

  const ticketHistory = useMemo(
    () => history.filter((item) => item.ticketId === params.id).sort((a, b) => b.changedAt.localeCompare(a.changedAt)),
    [history, params.id],
  );

  if (!ticket && loading) return <div className="page"><div className="panel empty-state">Cargando ticket...</div></div>;
  if (!ticket) return <div className="page"><div className="panel empty-state">{error ? <p role="alert">{error}</p> : <h2>Ticket no encontrado</h2>}<Link href="/tickets">Volver a tickets</Link></div></div>;

  const askAssistant = async () => {
    const agentQuestion = question.trim();
    if (!agentQuestion || assistantLoading) return;
    setAssistantError("");
    setAnswer("");
    setAnswerQuestion(agentQuestion);
    setAssistantLoading(true);
    try {
      const result = await requestAi<{ suggestion: string }>({
        action: "suggest",
        category: ticket.category,
        description: ticket.description,
        question: agentQuestion,
      });
      setAnswer(result.suggestion);
      setQuestion("");
    } catch (error) {
      setAnswerQuestion("");
      setAssistantError(error instanceof Error ? error.message : "El asistente no pudo generar una sugerencia.");
    } finally {
      setAssistantLoading(false);
    }
  };

  const statuses = [
    ticket.status,
    NEXT_TICKET_STATUS[ticket.status],
  ].filter((status): status is TicketStatus => status !== undefined);

  return (
    <div className="page">
      <Link className="back-link" href="/tickets"><ArrowLeft size={16} /> Todos los tickets</Link>
      <header className="detail-header">
        <div><p className="eyebrow">{ticket.id}</p><h1>{ticket.title}</h1><p>Creado el {new Date(ticket.createdAt).toLocaleDateString("es-CO")}</p></div>
        {profile?.role === "agente" && <div className="detail-actions">
          <select className="status-select" value={ticket.status} onChange={(event) => void updateStatus(ticket.id, event.target.value as TicketStatus)}>
            {statuses.map((item) => <option key={item}>{item}</option>)}
          </select>
          <button className="danger-button" disabled={ticket.status !== "Cerrado"} onClick={async () => { if (await deleteTicket(ticket.id)) router.push("/tickets"); }}><Trash2 size={16} /> Eliminar</button>
        </div>}
      </header>
      {error && <p className="data-error" role="alert">{error}</p>}
      <div className="detail-grid">
        <section className="panel detail-main">
          <p className="eyebrow">Descripción</p><p className="description">{ticket.description}</p>
          <div className="detail-fields">
            <div><small>Solicitante</small><strong>{ticket.requester}</strong></div>
            <div><small>Asignado a</small><strong>{ticket.assignee}</strong></div>
            <div><small>Categoría</small><strong>{ticket.category}</strong></div>
            <div><small>Prioridad</small><strong className={`priority-label ${ticket.priority.toLowerCase()}`}><i />{ticket.priority}</strong></div>
          </div>
        </section>
        <aside className="panel ai-panel">
          <div className="ai-heading"><span><Bot size={19} /></span><div><strong>Asistente de IA</strong><small>Analiza el ticket</small></div></div>
          <div className="ai-answer" aria-live="polite">
            {assistantLoading
              ? "Generando una respuesta para tu pregunta..."
              : answer
                ? <><small className="ai-answer-context">Pregunta: {answerQuestion}</small><p>{answer}</p></>
                : "Pregúntame por una solución inicial o por cómo responder al solicitante."}
          </div>
          {assistantError && <small className="ai-error" role="alert">{assistantError}</small>}
          <div className="ai-question">
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void askAssistant();
                }
              }}
              placeholder="Pregunta al asistente..."
            />
            <button
              type="button"
              onClick={() => void askAssistant()}
              disabled={!question.trim() || assistantLoading}
              aria-label={assistantLoading ? "Generando respuesta" : "Enviar pregunta"}
            >
              <Send size={16} />
            </button>
          </div>
        </aside>
      </div>
      <section className="panel history">
        <div className="panel-heading"><div><p className="eyebrow">Trazabilidad</p><h2>Historial de cambios</h2></div></div>
        {ticketHistory.map((item) => (
          <div className="history-row" key={item.id}><span><Clock3 size={16} /></span><div><strong>{item.previousStatus ? `${item.previousStatus} → ${item.newStatus}` : `Creado como ${item.newStatus}`}</strong><small>{new Date(item.changedAt).toLocaleString("es-CO")}</small></div></div>
        ))}
      </section>
    </div>
  );
}
