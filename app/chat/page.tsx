"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Send, UserRound } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { requestAi } from "@/lib/ai-client";
import { useConversations } from "@/lib/store";

export default function ChatPage() {
  const { profile } = useAuth();
  const {
    conversations,
    messages,
    loading,
    error,
    startConversation,
    sendMessage,
    joinConversation,
    leaveConversation,
    closeConversation,
  } = useConversations();
  const [selectedId, setSelectedId] = useState("");
  const [text, setText] = useState("");
  const [starting, setStarting] = useState(false);
  const [name, setName] = useState(profile?.full_name ?? "");
  const [subject, setSubject] = useState("");
  const [chatError, setChatError] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [suggestionError, setSuggestionError] = useState("");
  const lastSuggestedMessage = useRef("");

  const role = profile?.role ?? "solicitante";
  const selected =
    conversations.find((item) => item.id === selectedId) ?? conversations[0];
  const activeSelectedId = selected?.id ?? "";
  const visibleMessages = useMemo(
    () => messages.filter((item) => item.conversationId === activeSelectedId),
    [activeSelectedId, messages],
  );

  useEffect(() => {
    if (role !== "agente" || !selected?.agentJoined || selected.status !== "activa") return;
    const latestUserMessage = [...visibleMessages].reverse().find((item) => item.sender === "usuario");
    if (!latestUserMessage || lastSuggestedMessage.current === latestUserMessage.id) return;
    lastSuggestedMessage.current = latestUserMessage.id;
    let active = true;
    setSuggestion("");
    setSuggestionError("");
    void requestAi<{ reply: string }>({ action: "chat", message: latestUserMessage.text })
      .then((result) => {
        if (active) setSuggestion(result.reply);
      })
      .catch((cause: unknown) => {
        if (active) setSuggestionError(cause instanceof Error ? cause.message : "No se pudo obtener una sugerencia.");
      });
    return () => {
      active = false;
    };
  }, [role, selected?.agentJoined, selected?.status, visibleMessages]);

  const createConversation = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !subject.trim()) return;
    setChatError("");
    try {
      const conversationId = await startConversation(name.trim(), subject.trim());
      setSelectedId(conversationId);
      setStarting(false);
    } catch (cause) {
      setChatError(cause instanceof Error ? cause.message : "No se pudo iniciar el chat.");
    }
  };

  const send = async () => {
    if (!activeSelectedId || !text.trim() || selected?.status !== "activa") return;
    const message = text.trim();
    const sender = role === "agente" ? "agente" : "usuario";
    setChatError("");
    setText("");
    try {
      await sendMessage(activeSelectedId, sender, message);
      if (sender === "usuario" && !selected.agentJoined) {
        const result = await requestAi<{ reply: string }>({ action: "chat", message });
        await sendMessage(activeSelectedId, "ia", result.reply);
      }
    } catch (cause) {
      setChatError(cause instanceof Error ? cause.message : "No se pudo enviar el mensaje.");
    }
  };

  const join = async () => {
    if (!selected) return;
    setChatError("");
    try {
      await joinConversation(selected.id);
    } catch (cause) {
      setChatError(cause instanceof Error ? cause.message : "No se pudo unir al chat.");
    }
  };

  const leave = async () => {
    if (!selected) return;
    const latestMessage = visibleMessages.at(-1);
    setChatError("");
    try {
      await leaveConversation(selected.id);
      if (latestMessage?.sender === "usuario") {
        const result = await requestAi<{ reply: string }>({
          action: "chat",
          message: latestMessage.text,
        });
        await sendMessage(selected.id, "ia", result.reply);
      }
    } catch (cause) {
      setChatError(cause instanceof Error ? cause.message : "No se pudo devolver el chat a la IA.");
    }
  };

  const close = async () => {
    if (!selected) return;
    setChatError("");
    try {
      await closeConversation(selected.id);
    } catch (cause) {
      setChatError(cause instanceof Error ? cause.message : "No se pudo cerrar el chat.");
    }
  };

  return (
    <div className="page chat-page">
      <header className="page-header">
        <div><p className="eyebrow">Atención en tiempo real</p><h1>Chat en vivo</h1><p>{role === "agente" ? "Bandeja de conversaciones activas." : "Habla con el asistente o con un agente."}</p></div>
        {role === "solicitante" && <button className="primary-button" onClick={() => setStarting(true)}><Bot size={18} /> Iniciar conversación</button>}
      </header>
      {(error || chatError) && <p className="data-error" role="alert">{chatError || error}</p>}
      <section className="chat-shell">
        <aside className="conversation-list">
          <div className="conversation-heading"><strong>{role === "agente" ? "Bandeja" : "Mis conversaciones"}</strong><span>{conversations.filter((item) => item.status === "activa").length}</span></div>
          {conversations.map((conversation) => (
            <button key={conversation.id} className={`conversation-item ${conversation.id === activeSelectedId ? "active" : ""}`} onClick={() => setSelectedId(conversation.id)}>
              <span className="conversation-avatar"><UserRound size={17} /></span>
              <div><strong>{conversation.userName}</strong><small>{conversation.subject}</small></div>
              {conversation.agentJoined && <Bot size={15} />}
            </button>
          ))}
          {loading && <p className="empty-state">Cargando conversaciones...</p>}
          {!loading && !conversations.length && <p className="empty-state">No hay conversaciones.</p>}
        </aside>
        <div className="chat-main">
          {selected ? (
            <>
              <header className="chat-header">
                <div><strong>{selected.userName}</strong><small>{selected.agentJoined ? "Agente conectado" : "Atención por IA"} · {selected.status === "activa" ? "Activa" : "Cerrada"}</small></div>
                <span className="role-badge">{role === "agente" ? "Agente" : "Solicitante"}</span>
              </header>
              <div className="messages">
                {visibleMessages.map((message) => (
                  <div key={message.id} className={`message ${message.sender === (role === "agente" ? "agente" : "usuario") ? "mine" : ""}`}>
                    <span className={`message-avatar ${message.sender}`}>{message.sender === "ia" ? <Bot size={15} /> : <UserRound size={15} />}</span>
                    <div><small>{message.sender === "ia" ? "Asistente IA" : message.sender === "agente" ? "Agente" : "Solicitante"} · {new Date(message.createdAt).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</small><p>{message.text}</p></div>
                  </div>
                ))}
              </div>
              {role === "agente" && selected.agentJoined && selected.status === "activa" && (
                <aside className="ai-suggestion">
                  <strong><Bot size={15} /> Sugerencia privada de Gemini</strong>
                  <p>{suggestion || suggestionError || "Analizando el último mensaje del solicitante..."}</p>
                  {suggestion && <button onClick={() => setText(suggestion)}>Usar sugerencia</button>}
                </aside>
              )}
              <footer className="chat-compose">
                <input disabled={selected.status !== "activa"} value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void send()} placeholder={selected.status === "activa" ? "Escribe un mensaje..." : "Conversación cerrada"} />
                <button disabled={selected.status !== "activa"} onClick={() => void send()} aria-label="Enviar mensaje"><Send size={17} /></button>
              </footer>
              {role === "agente" && <div className="chat-actions">
                {!selected.agentJoined && selected.status === "activa" && <button onClick={() => void join()}>Unirme a la conversación</button>}
                {selected.agentJoined && selected.status === "activa" && <button onClick={() => void leave()}>Devolver a la IA</button>}
                {selected.status === "activa" && <button onClick={() => void close()}>Cerrar conversación</button>}
              </div>}
            </>
          ) : <div className="chat-empty"><Bot size={36} /><h2>{loading ? "Conectando al chat..." : "Selecciona una conversación"}</h2><p>Los mensajes se sincronizan con Supabase Realtime.</p></div>}
        </div>
      </section>
      {starting && <div className="modal-backdrop"><form className="modal" onSubmit={createConversation}><header><div><p className="eyebrow">Nueva atención</p><h2>Iniciar chat</h2></div><button type="button" className="modal-close" onClick={() => setStarting(false)}>×</button></header><label>Tu nombre<input required value={name} onChange={(event) => setName(event.target.value)} /></label><label>¿Qué necesitas?<input required value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Ej. Problema con el correo" /></label><footer><button type="button" className="secondary-button" onClick={() => setStarting(false)}>Cancelar</button><button type="submit" className="primary-button">Comenzar</button></footer></form></div>}
    </div>
  );
}
