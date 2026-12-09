export type TicketStatus = "Abierto" | "En Progreso" | "Resuelto" | "Cerrado";
export const NEXT_TICKET_STATUS: Partial<Record<TicketStatus, TicketStatus>> = {
  Abierto: "En Progreso",
  "En Progreso": "Resuelto",
  Resuelto: "Cerrado",
};
export type TicketPriority = "Baja" | "Media" | "Alta";
export type TicketSentiment = "frustrado" | "neutral" | "urgente";
export type TicketCategory =
  | "Hardware"
  | "Software"
  | "Red"
  | "Cuenta"
  | "Correo"
  | "Otro";

export type TicketAnalysis = {
  category: TicketCategory;
  priority: TicketPriority;
  sentiment: TicketSentiment;
  scope: "soporte_edulabs" | "fuera_de_alcance";
  summary: string;
  priorityReason: string;
  recommendedActions: string[];
  suggestedReply: string;
  provider: "gemini";
};

export type Ticket = {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  assignee: string;
  requester: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
};

export type StatusHistory = {
  id: string;
  ticketId: string;
  previousStatus: TicketStatus | null;
  newStatus: TicketStatus;
  changedAt: string;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  sender: "usuario" | "agente" | "ia";
  text: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  userName: string;
  subject: string;
  status: "activa" | "cerrada";
  agentJoined: boolean;
  createdAt: string;
  closedAt?: string;
};
