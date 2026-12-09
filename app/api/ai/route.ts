import { answerChat, analyzeTicket, suggestTicketResponse } from "@/lib/gemini";
import { authenticateSupabaseRequest } from "@/lib/supabase-server";
import type { TicketCategory } from "@/lib/types";

const categories: TicketCategory[] = [
  "Hardware",
  "Software",
  "Red",
  "Cuenta",
  "Correo",
  "Otro",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function POST(request: Request) {
  const auth = await authenticateSupabaseRequest(request);
  if (!auth.configured) {
    return Response.json({ error: "Supabase no está configurado." }, { status: 503 });
  }
  if (!auth.authenticated) {
    return Response.json({ error: "Inicia sesión para usar el asistente." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "El cuerpo de la solicitud debe ser JSON válido." }, { status: 400 });
  }
  if (!isRecord(body)) {
    return Response.json({ error: "Solicitud no válida." }, { status: 400 });
  }
  const action = body.action;
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (action === "analyze" && text) {
    if (text.length > 5000) {
      return Response.json({ error: "La descripción debe tener 5000 caracteres o menos." }, { status: 400 });
    }
    try {
      return Response.json(await analyzeTicket(text));
    } catch (error) {
      console.error("Gemini ticket analysis failed:", error);
      return Response.json({ error: "No se pudo analizar el ticket con Gemini. Verifica la clave y vuelve a intentarlo." }, { status: 502 });
    }
  }
  if (action === "suggest" && description && question) {
    if (
      description.length > 5000 ||
      question.length > 1000 ||
      !categories.includes(body.category as TicketCategory)
    ) {
      return Response.json({ error: "Categoría o descripción no válida." }, { status: 400 });
    }
    try {
      return Response.json(
        await suggestTicketResponse(body.category as TicketCategory, description, question),
      );
    } catch (error) {
      console.error("Gemini ticket suggestion failed:", error);
      return Response.json({ error: "No se pudo generar una sugerencia con Gemini. Verifica la clave y vuelve a intentarlo." }, { status: 502 });
    }
  }
  if (action === "chat" && message) {
    if (message.length > 3000) {
      return Response.json({ error: "El mensaje debe tener 3000 caracteres o menos." }, { status: 400 });
    }
    try {
      return Response.json(await answerChat(message));
    } catch (error) {
      console.error("Gemini chat response failed:", error);
      return Response.json({ error: "Gemini no pudo responder. Verifica la clave y vuelve a intentarlo." }, { status: 502 });
    }
  }
  return Response.json({ error: "Acción no válida" }, { status: 400 });
}
