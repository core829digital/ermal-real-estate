import { NotificationsList } from "@/components/admin/NotificationsList";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listNotifications } from "@/lib/data/notifications";

export default async function NotificationsPage() {
  await requireAdmin();
  const items = await listNotifications(200);
  return (
    <>
      <PageHeader title="Notifiche" description="Prenotazioni, pagamenti, messaggi, iscrizioni e avvisi di sicurezza in un unico flusso. Aggiornamento automatico ogni 15 secondi." />
      <NotificationsList items={items} />
    </>
  );
}
