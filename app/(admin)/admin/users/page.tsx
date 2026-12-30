import type { Metadata } from "next";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Search } from "lucide-react";
import {
  RoleSelect,
  SuspendUserButton,
} from "@/components/admin/admin-action-buttons";
import { UserAvatar } from "@/components/user-avatar";
import { AdminSetupNotice, AdminShell } from "@/components/shells/admin-shell";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { listAdminUsers } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Manage users",
  robots: { index: false },
};

async function UsersTable({
  admin,
  search,
  selfId,
}: {
  admin: SupabaseClient;
  search: string;
  selfId: string;
}) {
  const users = await listAdminUsers(admin, search || undefined);

  if (users.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
        No users match “{search}”. Try a different name or email.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Creator profile</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Joined</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => {
            const isSelf = user.id === selfId;
            return (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <UserAvatar name={user.fullName} src={user.avatarUrl} className="size-8" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {user.fullName}
                        {isSelf ? (
                          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                            (you)
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleSelect userId={user.id} role={user.role} disabled={isSelf} />
                </TableCell>
                <TableCell>
                  {user.creatorStatus ? (
                    <StatusBadge
                      label={
                        user.creatorStatus === "approved"
                          ? "Approved"
                          : user.creatorStatus === "pending"
                            ? "Under review"
                            : "Needs changes"
                      }
                      tone={
                        user.creatorStatus === "approved"
                          ? "success"
                          : user.creatorStatus === "pending"
                            ? "warning"
                            : "danger"
                      }
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {user.isSuspended ? (
                    <Badge variant="destructive">Suspended</Badge>
                  ) : (
                    <Badge variant="secondary">Active</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(user.createdAt)}
                </TableCell>
                <TableCell className="text-right">
                  <SuspendUserButton
                    userId={user.id}
                    suspended={user.isSuspended}
                    disabled={isSelf}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.slice(0, 80).trim() : "";
  const viewer = await requireAdmin();
  const admin = createAdminClient();

  return (
    <AdminShell
      title="Users"
      description="Search accounts, change roles and suspend accounts that break the rules."
    >
      {!admin ? (
        <AdminSetupNotice />
      ) : (
        <>
          <form
            action="/admin/users"
            method="get"
            role="search"
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative w-full max-w-sm">
              <label htmlFor="admin-user-search" className="sr-only">
                Search users by name or email
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                id="admin-user-search"
                name="q"
                type="search"
                defaultValue={search}
                maxLength={80}
                placeholder="Search by name or email"
                className="h-10 rounded-xl bg-card pl-9"
              />
            </div>
            <Button type="submit" variant="secondary" className="h-10 rounded-xl px-4">
              Search
            </Button>
          </form>

          <UsersTable admin={admin} search={search} selfId={viewer.user.id} />
        </>
      )}
    </AdminShell>
  );
}
