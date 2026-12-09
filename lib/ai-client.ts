"use client";

import { getSupabaseClient } from "./supabase";

export async function requestAi<T>(payload: Record<string, string>) {
  const client = getSupabaseClient();
  if (!client) throw new Error("Configura Supabase antes de usar el asistente.");
  const { data, error } = await client.auth.getSession();
  if (error) throw new Error(error.message);
  const token = data.session?.access_token;
  if (!token) throw new Error("Inicia sesión para usar el asistente.");

  const response = await fetch("/api/ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const result = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(result.error ?? "El asistente no pudo completar la solicitud.");
  }
  return result;
}
