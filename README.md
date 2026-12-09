# Edu Labs Help Desk

Help Desk para Edu Labs con autenticación por Supabase, tickets con trazabilidad, Gemini y chat sincronizado en tiempo real.

## Funcionalidades

- Registro e inicio de sesión con roles `solicitante` y `agente`.
- Tickets e historial persistidos en Supabase; las reglas de RLS limitan la lectura y escritura por rol.
- Gemini para clasificar tickets y mostrar resumen, motivo de prioridad, pasos sugeridos y una respuesta inicial; también responde en el chat y ofrece sugerencias privadas al agente. Las solicitudes ajenas al soporte se identifican y derivan sin dar consejos especializados. La clave de Gemini solo se usa en el servidor.
- Conversaciones compartidas mediante Supabase Realtime; la IA responde automáticamente a los mensajes del solicitante y, mientras un agente está unido, también le ofrece sugerencias privadas opcionales.
- La aplicación no usa `localStorage` como fuente de datos.

## Requisitos

- Node.js 20 o posterior y npm.
- Un proyecto Supabase.
- Una clave de Gemini AI Studio. Sin esa clave, la API responde con error en lugar de simular la IA.

## Configuración

1. En Supabase, abre **SQL Editor** y ejecuta en orden:
   - `supabase/migrations/001_helpdesk.sql`
   - `supabase/migrations/002_auth_and_realtime.sql`
   No se requiere una migración adicional para restablecer contraseñas.
2. En **Project Settings → API**, copia el Project URL y la clave pública (`publishable` o `anon`). Nunca uses `service_role` en el navegador.
3. En Google AI Studio crea una clave de Gemini.
4. Agrega estas variables a `.env.local` en la raíz del proyecto. Si ya existe, conserva su contenido y añade las variables que falten:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=tu_clave_publica
   GEMINI_API_KEY=tu_clave_de_gemini
   ```

   También se acepta `NEXT_PUBLIC_SUPABASE_ANON_KEY` en lugar de `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Detén y reinicia el servidor para que Next.js lea las variables:

   ```bash
   npm run dev
   ```

`.env.local` está excluido de Git. No copies credenciales a código fuente, capturas, video ni chat.

## Cuentas y roles

1. Abre `/login` y crea una cuenta con correo y contraseña. El registro comienza como `solicitante`.
2. Confirma el correo si Supabase Auth lo requiere y luego inicia sesión.
3. Para habilitar una cuenta de agente, ejecútalo como administrador desde SQL Editor, cambiando el correo:

   ```sql
   update public.profiles p
   set role = 'agente'
   from auth.users u
   where p.id = u.id and u.email = 'agente@ejemplo.com';
   ```

El rol no se puede escoger desde el formulario de registro.

Para recuperar el acceso, pulsa **¿Olvidaste tu contraseña?**, solicita el enlace por correo y abre el enlace desde el mismo dispositivo. Supabase debe permitir la URL de redirección `/reset-password` en **Authentication → URL Configuration**.

## Uso

### Tickets

1. Inicia sesión como solicitante o agente y abre **Tickets**.
2. Crea un ticket con solicitante, título y descripción; **Analizar con IA** sugiere categoría, prioridad y sentimiento, y presenta un resumen, el motivo de prioridad, pasos de atención y una respuesta inicial.
3. Los agentes pueden avanzar el estado en orden: Abierto → En Progreso → Resuelto → Cerrado. El historial lo escribe un trigger de base de datos.
4. Solo un agente puede eliminar un ticket cerrado.

### Asistente

Abre un ticket, escribe una pregunta al asistente y recibe una sugerencia de Gemini basada en el reporte.

### Chat

El solicitante inicia una conversación y Gemini responde automáticamente a cada mensaje, incluso cuando hay un agente conectado. El equipo humano atiende de lunes a viernes, de 8:00 a. m. a 5:00 p. m. (America/Bogota, UTC-5); Gemini sigue disponible fuera de ese horario. Al unirse un agente, los mensajes se comparten vía Realtime y Gemini también muestra sugerencias privadas opcionales para ese agente.

## Validación local

```bash
npm install
npm run lint
npm run build
npm run dev
```

La aplicación requiere variables y migraciones para operar. Si falta la configuración de Supabase, muestra un aviso y no carga datos de demostración.

## Despliegue y entregables

El código puede desplegarse en Vercel. Configura allí `NEXT_PUBLIC_SUPABASE_URL`, la clave pública y `GEMINI_API_KEY`; configura también las URL permitidas de autenticación en Supabase. Aún se necesita desplegar y probar la solución con dos cuentas reales antes de enviar el enlace.

- Manual de uso: `MANUAL.md`.
- Migraciones: `supabase/migrations/`.
