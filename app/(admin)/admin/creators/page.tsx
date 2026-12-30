import type { Metadata } from "next";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BadgeCheck } from "lucide-react";
import { CreatorReviewButtons } from "@/components/admin/admin-action-buttons";
import { EmptyState } from "@/components/empty-state";
import { AdminSetupNotice, AdminShell } from "@/components/shells/admin-shell";
import { CreatorStatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { listAdminCreators } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Manage creators",
  robots: { index: false },
};

async function CreatorsContent({ admin }: { admin: SupabaseClient }) {
  const creators = await listAdminCreators(admin);
  const pending = creators.filter((creator) => creator.status === "pending");

  return (
    <>
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold">
            Pending approvals ({pending.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            Review each application. Approved creators can publish services immediately.
          </p>
        </div>

        {pending.length === 0 ? (
          <EmptyState
            icon={<BadgeCheck aria-hidden />}
            title="No creator applications waiting"
            description="New applications land here for approval."
            className="py-8"
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((creator) => (
              <li
                key={creator.id}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading text-base font-bold">
                      {creator.displayName}
                      {creator.city ? (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          {creator.city}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm text-muted-foreground">{creator.headline}</p>
                    <p className="text-xs text-muted-foreground">
                      {creator.email} · applied {formatDate(creator.createdAt)}
                    </p>
                  </div>
                  <CreatorReviewButtons creatorId={creator.id} status={creator.status} />
                </div>
                {creator.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {creator.skills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="font-medium">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-lg font-bold">All creators ({creators.length})</h2>

        {creators.length === 0 ? (
          <EmptyState
            title="No creators yet"
            description="Creator profiles will appear here once users apply."
            className="py-8"
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Creator</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead className="text-right">Services</TableHead>
                  <TableHead className="text-right">Completed</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {creators.map((creator) => (
                  <TableRow key={creator.id}>
                    <TableCell>
                      <p className="text-sm font-semibold">{creator.displayName}</p>
                      <p className="max-w-56 truncate text-xs text-muted-foreground">
                        {creator.headline}
                      </p>
                      <p className="max-w-56 truncate text-xs text-muted-foreground">
                        {creator.email}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {creator.city ?? "—"}
                    </TableCell>
                    <TableCell className="text-right text-sm">{creator.servicesCount}</TableCell>
                    <TableCell className="text-right text-sm">
                      {creator.completedOrders}
                    </TableCell>
                    <TableCell>
                      <CreatorStatusBadge status={creator.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(creator.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end">
                        <CreatorReviewButtons
                          creatorId={creator.id}
                          status={creator.status}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}

export default async function AdminCreatorsPage() {
  await requireAdmin();
  const admin = createAdminClient();

  return (
    <AdminShell
      title="Creators"
      description="Approve or reject creator applications and monitor their activity."
    >
      {!admin ? <AdminSetupNotice /> : <CreatorsContent admin={admin} />}
    </AdminShell>
  );
}
