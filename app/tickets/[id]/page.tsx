import { Suspense } from "react";
import TicketDetail from "./TicketDetail";

export default function TicketDetailPage() {
  return (
    <Suspense fallback={<div className="page"><div className="panel empty-state">Cargando ticket...</div></div>}>
      <TicketDetail />
    </Suspense>
  );
}
