import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";

// Used for screens whose data source isn't wired yet (Timetable = Excel import,
// Coursework/Announcements/Opportunities = Google APIs). Shows the standard
// empty state so navigation is complete and the app never has dead links.
export function Placeholder({
  title,
  subtitle,
  message,
  showPortalButton = false,
}: {
  title: string;
  subtitle?: string;
  message: string;
  showPortalButton?: boolean;
}) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <EmptyState message={message} showPortalButton={showPortalButton} />
    </>
  );
}
