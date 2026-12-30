import type { Metadata } from "next";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DeleteServiceAdminButton,
  ServiceModerationSelect,
} from "@/components/admin/admin-action-buttons";
import { EmptyState } from "@/components/empty-state";
import { AdminSetupNotice, AdminShell } from "@/components/shells/admin-shell";
import { ServiceStatusBadge } from "@/components/status-badge";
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
import { listAdminServices } from "@/lib/data/admin";
import { formatDate, formatINR } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Moderate services",
  robots: { index: false },
};

async function ServicesTable({ admin }: { admin: SupabaseClient }) {
  const services = await listAdminServices(admin);

  if (services.length === 0) {
    return (
      <EmptyState
        title="No services yet"
        description="Services created by creators will appear here for moderation."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Service</TableHead>
            <TableHead>Creator</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">From</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Moderate</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.map((service) => (
            <TableRow key={service.id}>
              <TableCell>
                <p className="max-w-64 truncate text-sm font-semibold">
                  {service.status === "published" ? (
                    <Link href={`/services/${service.id}`} className="hover:underline">
                      {service.title}
                    </Link>
                  ) : (
                    service.title
                  )}
                </p>
                <p className="text-xs text-muted-foreground">{service.categoryName}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {service.isFeatured ? (
                    <Badge variant="secondary">Featured</Badge>
                  ) : null}
                  {service.isDemo ? <Badge variant="outline">Demo</Badge> : null}
                </div>
              </TableCell>
              <TableCell className="text-sm">{service.creatorName}</TableCell>
              <TableCell>
                <ServiceStatusBadge status={service.status} />
              </TableCell>
              <TableCell className="text-right text-sm">
                {service.startingPrice > 0 ? formatINR(service.startingPrice) : "—"}
              </TableCell>
              <TableCell className="text-right text-sm">{service.ordersCount}</TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {formatDate(service.createdAt)}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <ServiceModerationSelect
                    serviceId={service.id}
                    status={service.status}
                  />
                  <DeleteServiceAdminButton serviceId={service.id} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default async function AdminServicesPage() {
  await requireAdmin();
  const admin = createAdminClient();

  return (
    <AdminShell
      title="Services"
      description="Publish, pause or flag services, and remove listings that break Craftsy rules."
    >
      {!admin ? <AdminSetupNotice /> : <ServicesTable admin={admin} />}
    </AdminShell>
  );
}
