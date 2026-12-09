import type { TicketCategory, TicketPriority, TicketStatus } from "./types";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Profile = {
  id: string;
  full_name: string;
  role: "solicitante" | "agente";
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        Profile,
        Pick<Profile, "id"> & Partial<Pick<Profile, "full_name" | "role" | "created_at">>,
        Partial<Pick<Profile, "full_name">>
      >;
      tickets: Table<
        {
          id: string;
          title: string;
          description: string;
          category: TicketCategory;
          assignee: string;
          requester: string;
          requester_id: string | null;
          priority: TicketPriority;
          status: TicketStatus;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          title: string;
          description: string;
          category: TicketCategory;
          assignee: string;
          requester: string;
          requester_id: string;
          priority: TicketPriority;
          status?: TicketStatus;
        },
        Partial<{
          title: string;
          description: string;
          category: TicketCategory;
          assignee: string;
          requester: string;
          priority: TicketPriority;
          status: TicketStatus;
          updated_at: string;
        }>
      >;
      ticket_status_history: Table<
        {
          id: string;
          ticket_id: string;
          previous_status: TicketStatus | null;
          new_status: TicketStatus;
          changed_at: string;
        },
        {
          id?: string;
          ticket_id: string;
          previous_status?: TicketStatus | null;
          new_status: TicketStatus;
          changed_at?: string;
        },
        never
      >;
      conversations: Table<
        {
          id: string;
          requester_id: string | null;
          user_name: string;
          subject: string;
          status: "activa" | "cerrada";
          agent_joined: boolean;
          created_at: string;
          closed_at: string | null;
        },
        {
          id?: string;
          requester_id: string;
          user_name: string;
          subject: string;
          status?: "activa" | "cerrada";
          agent_joined?: boolean;
          created_at?: string;
          closed_at?: string | null;
        },
        Partial<{
          status: "activa" | "cerrada";
          agent_joined: boolean;
          closed_at: string | null;
        }>
      >;
      chat_messages: Table<
        {
          id: string;
          conversation_id: string;
          sender_id: string;
          sender: "usuario" | "agente" | "ia";
          text: string;
          created_at: string;
        },
        {
          id?: string;
          conversation_id: string;
          sender_id: string;
          sender: "usuario" | "agente" | "ia";
          text: string;
          created_at?: string;
        },
        never
      >;
    };
    Views: Record<never, never>;
    Functions: {
      is_agent: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: {
      ticket_category: TicketCategory;
      ticket_priority: TicketPriority;
      ticket_status: TicketStatus;
      app_role: Profile["role"];
    };
    CompositeTypes: Record<never, never>;
  };
};
