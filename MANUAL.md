# Manual de uso — Edu Labs Help Desk

## 1. Para qué sirve

El sistema organiza solicitudes de soporte y facilita el trabajo de solicitantes y agentes. Los tickets y mensajes se almacenan en la base compartida de Supabase.

## 2. Acceso

1. Abre la dirección de la aplicación.
2. Crea una cuenta con tu nombre, correo y contraseña, o inicia sesión.
3. Las cuentas nuevas tienen rol **Solicitante**. El administrador debe habilitar el rol **Agente** desde Supabase.
4. Si olvidaste la contraseña, pulsa **¿Olvidaste tu contraseña?**, escribe tu correo y solicita el enlace. Abre el correo y sigue el enlace para elegir una contraseña nueva. El proceso funciona igual para ambos roles.

## 3. Crear y consultar tickets

1. Ve a **Tickets** y selecciona **Crear ticket**.
2. Completa solicitante, título y descripción.
3. Pulsa **Analizar con IA** para ver categoría, prioridad y sentimiento, además de un resumen, el motivo de prioridad, pasos sugeridos y una respuesta inicial. Revisa las sugerencias antes de crear el ticket; las solicitudes fuera del alcance técnico se identifican para derivación.
4. Revisa las sugerencias y crea el ticket.
5. Busca por título o solicitante y utiliza los filtros de estado y categoría.
6. Abre un ticket para consultar su descripción e historial.

## 4. Cambiar estado

Los agentes pueden avanzar el ticket en este orden: **Abierto → En Progreso → Resuelto → Cerrado**. Cada cambio queda guardado en el historial. Solo los agentes pueden actualizar o eliminar tickets, y solo se puede eliminar uno cerrado.

## 5. Asistente IA

En la creación, analiza la descripción del problema. En el detalle, escribe una pregunta para que Gemini proponga una respuesta inicial; el agente decide si la usa.

## 6. Chat

1. Como solicitante, pulsa **Iniciar conversación** y describe el motivo.
2. Gemini responde automáticamente a los mensajes del solicitante, incluso cuando hay un agente conectado. El horario humano es de lunes a viernes, de 8:00 a. m. a 5:00 p. m. (America/Bogota, UTC-5); la IA sigue disponible fuera de ese horario.
3. El agente abre la conversación desde su bandeja y pulsa **Unirme a la conversación**.
4. Gemini sigue respondiendo al solicitante y, además, genera sugerencias privadas opcionales para el agente. El agente puede insertarlas en su mensaje, revisarlas y decidir si las envía.
5. Si el agente deja la atención, pulsa **Devolver a la IA** para indicar que ya no está atendiendo; las respuestas automáticas siguen activas.
6. El agente cierra la conversación al terminar. El historial permanece guardado en Supabase.

## Preguntas frecuentes

- **No puedo iniciar sesión:** confirma el correo si el proyecto Supabase lo requiere y revisa que URL/clave pública estén configuradas.
- **No aparecen tickets:** la cuenta solicitante solo ve los suyos; un agente ve la bandeja compartida. Verifica también que se ejecutaron ambas migraciones.
- **No puedo cambiar el estado:** solo un agente puede hacerlo y los estados avanzan en orden.
- **Gemini no responde:** verifica `GEMINI_API_KEY` en el entorno del servidor y revisa que siga activa.
- **No veo mensajes nuevos:** confirma que Realtime esté habilitado y que la migración `002_auth_and_realtime.sql` se ejecutó.
