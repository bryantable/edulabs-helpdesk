import { Suspense } from "react";
import TicketsClient from "./TicketsClient";

export default function TicketsPage() {
  return (
    <Suspense fallback={<div className="page"><div className="panel empty-state">Cargando tickets...</div></div>}>
      <TicketsClient />
    </Suspense>
  );
}
