"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  ChatMessage,
  Conversation,
  StatusHistory,
  Ticket,
  TicketStatus,
} from "./types";
import { NEXT_TICKET_STATUS } from "./types";
import { getSupabaseClient } from "./supabase";

const databaseSetupMessage =
  "No se pudo conectar con Supabase. Revisa las variables de entorno y ejecuta las migraciones.";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : databaseSetupMessage;
}

function mapTicket(row: {
  id: string;
  title: string;
  description: string;
  category: Ticket["category"];
  assignee: string;
  requester: string;
  priority: Ticket["priority"];
  status: TicketStatus;
  created_at: string;
  updated_at: string;
}): Ticket {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    assignee: row.assignee,
    requester: row.requester,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapHistory(row: {
  id: string;
  ticket_id: string;
  previous_status: TicketStatus | null;
  new_status: TicketStatus;
  changed_at: string;
}): StatusHistory {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    changedAt: row.changed_at,
  };
}

function mapConversation(row: {
  id: string;
  user_name: string;
  subject: string;
  status: Conversation["status"];
  agent_joined: boolean;
  created_at: string;
  closed_at: string | null;
}): Conversation {
  return {
    id: row.id,
    userName: row.user_name,
    subject: row.subject,
    status: row.status,
    agentJoined: row.agent_joined,
    createdAt: row.created_at,
    ...(row.closed_at ? { closedAt: row.closed_at } : {}),
  };
}

function mapMessage(row: {
  id: string;
  conversation_id: string;
  sender: ChatMessage["sender"];
  text: string;
  created_at: string;
}): ChatMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    sender: row.sender,
    text: row.text,
    createdAt: row.created_at,
  };
}

async function getUserId(client: NonNullable<ReturnType<typeof getSupabaseClient>>) {
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Inicia sesión para continuar.");
  return data.user.id;
}

export function useTickets() {
  const client = getSupabaseClient();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [history, setHistory] = useState<StatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!client) {
      setError(databaseSetupMessage);
      setLoading(false);
      return;
    }
    try {
      const [ticketResult, historyResult] = await Promise.all([
        client.from("tickets").select("*").order("created_at", { ascending: false }),
        client.from("ticket_status_history").select("*").order("changed_at", { ascending: false }),
      ]);
      const failure = ticketResult.error ?? historyResult.error;
      if (failure) {
        setError(failure.message);
      } else {
        setTickets((ticketResult.data ?? []).map(mapTicket));
        setHistory((historyResult.data ?? []).map(mapHistory));
        setError("");
      }
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    const channel = client?.channel("helpdesk-tickets")
      .on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "ticket_status_history" }, () => void load())
      .subscribe();
    queueMicrotask(() => void load());
    return () => {
      if (client && channel) void client.removeChannel(channel);
    };
  }, [client, load]);

  const createTicket = async (
    ticket: Omit<Ticket, "id" | "createdAt" | "updatedAt" | "status">,
  ) => {
    if (!client) {
      setError(databaseSetupMessage);
      return false;
    }
    try {
      const requesterId = await getUserId(client);
      const { error: insertError } = await client.from("tickets").insert({
        ...ticket,
        id: `TK-${crypto.randomUUID().toUpperCase()}`,
        requester_id: requesterId,
        status: "Abierto",
      });
      if (insertError) throw insertError;
      await load();
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    }
  };

  const updateStatus = async (ticketId: string, status: TicketStatus) => {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (!client || !ticket || NEXT_TICKET_STATUS[ticket.status] !== status) {
      setError("El cambio de estado no está permitido.");
      return false;
    }
    const { error: updateError } = await client
      .from("tickets")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", ticketId);
    if (updateError) {
      setError(updateError.message);
      return false;
    }
    await load();
    return true;
  };

  const deleteTicket = async (ticketId: string) => {
    if (!client) {
      setError(databaseSetupMessage);
      return false;
    }
    const { data, error: deleteError } = await client
      .from("tickets")
      .delete()
      .eq("id", ticketId)
      .eq("status", "Cerrado")
      .select("id")
      .maybeSingle();
    if (deleteError || !data) {
      setError(deleteError?.message ?? "Solo se pueden eliminar tickets cerrados.");
      return false;
    }
    await load();
    return true;
  };

  return { tickets, history, loading, error, createTicket, updateStatus, deleteTicket };
}

export function useConversations() {
  const client = getSupabaseClient();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!client) {
      setError(databaseSetupMessage);
      setLoading(false);
      return;
    }
    try {
      const [conversationResult, messageResult] = await Promise.all([
        client.from("conversations").select("*").order("created_at", { ascending: false }),
        client.from("chat_messages").select("*").order("created_at", { ascending: true }),
      ]);
      const failure = conversationResult.error ?? messageResult.error;
      if (failure) {
        setError(failure.message);
      } else {
        setConversations((conversationResult.data ?? []).map(mapConversation));
        setMessages((messageResult.data ?? []).map(mapMessage));
        setError("");
      }
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    const channel = client?.channel("helpdesk-chat")
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () => void load())
      .subscribe();
    queueMicrotask(() => void load());
    return () => {
      if (client && channel) void client.removeChannel(channel);
    };
  }, [client, load]);

  const startConversation = async (userName: string, subject: string) => {
    if (!client) throw new Error(databaseSetupMessage);
    const requesterId = await getUserId(client);
    const { data, error: insertError } = await client
      .from("conversations")
      .insert({ requester_id: requesterId, user_name: userName, subject })
      .select("*")
      .single();
    if (insertError) throw insertError;
    const { error: welcomeError } = await client.from("chat_messages").insert({
      conversation_id: data.id,
      sender_id: requesterId,
      sender: "ia",
      text: "Hola. Soy el asistente de Edu Labs. Cuéntame qué necesitas y te ayudaré.",
    });
    if (welcomeError) throw welcomeError;
    await load();
    return data.id;
  };

  const sendMessage = async (
    conversationId: string,
    sender: ChatMessage["sender"],
    text: string,
  ) => {
    if (!client) throw new Error(databaseSetupMessage);
    const senderId = await getUserId(client);
    const { error: insertError } = await client.from("chat_messages").insert({
      conversation_id: conversationId,
      sender_id: senderId,
      sender,
      text,
    });
    if (insertError) throw insertError;
    await load();
  };

  const joinConversation = async (conversationId: string) => {
    if (!client) throw new Error(databaseSetupMessage);
    const { error: updateError } = await client
      .from("conversations")
      .update({ agent_joined: true })
      .eq("id", conversationId)
      .eq("status", "activa");
    if (updateError) throw updateError;
    await load();
  };

  const leaveConversation = async (conversationId: string) => {
    if (!client) throw new Error(databaseSetupMessage);
    const { error: updateError } = await client
      .from("conversations")
      .update({ agent_joined: false })
      .eq("id", conversationId)
      .eq("status", "activa");
    if (updateError) throw updateError;
    await load();
  };

  const closeConversation = async (conversationId: string) => {
    if (!client) throw new Error(databaseSetupMessage);
    const { error: updateError } = await client
      .from("conversations")
      .update({ status: "cerrada", closed_at: new Date().toISOString() })
      .eq("id", conversationId);
    if (updateError) throw updateError;
    await load();
  };

  return {
    conversations,
    messages,
    loading,
    error,
    startConversation,
    sendMessage,
    joinConversation,
    leaveConversation,
    closeConversation,
  };
}
