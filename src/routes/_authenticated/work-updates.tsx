import { createFileRoute } from "@tanstack/react-router";
import { RoleGuard } from "@/components/role-guard";
import { AdminWorkUpdates } from "@/components/work-updates/admin-work-updates";
import { EmployeeWorkUpdates } from "@/components/work-updates/employee-work-updates";
import { useUserRole } from "@/hooks/use-role";

export const Route = createFileRoute("/_authenticated/work-updates")({
  head: () => ({
    meta: [
      { title: "Work Updates · MySocLabs" },
      {
        name: "description",
        content: "Submit daily work updates and review employee submissions at MySocLabs.",
      },
      { property: "og:title", content: "Work Updates · MySocLabs" },
      {
        property: "og:description",
        content: "Submit daily work updates and review employee submissions at MySocLabs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RoleGuard allow={["employee", "super_admin", "hr_admin"]} fallbackTo="/me">
      <WorkUpdatesPage />
    </RoleGuard>
  ),
});

// One sidebar entry, two views: employees submit and read their own updates, admins review every
// submission. The database policies decide what each caller can actually read.
function WorkUpdatesPage() {
  const { role } = useUserRole();
  if (role === "super_admin" || role === "hr_admin") return <AdminWorkUpdates />;
  return <EmployeeWorkUpdates />;
}
