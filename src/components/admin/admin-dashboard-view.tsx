"use client";

import * as React from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminDeleteUserAction,
  adminResetUserPasswordAction,
  adminToggleUserStatusAction,
  adminUpdateUserAction,
  sendAdminEmailAction,
} from "@/actions/admin";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ADMIN_SCOPES,
  ADMIN_SCOPE_META,
  ALL_ADMIN_SCOPES,
  type AdminScope,
} from "@/lib/admin-scopes";
import type { AdminSystemStats, AdminUserSummary } from "@/lib/admin-data";
import { formatBDT, formatDigits } from "@/lib/currency";
import { formatDhakaDate } from "@/lib/timezone";

interface AdminDashboardViewProps {
  currentAdminId: string;
  adminScopes: AdminScope[];
  stats: AdminSystemStats;
  users: AdminUserSummary[];
  useBengaliDigits: boolean;
}

export function AdminDashboardView({
  currentAdminId,
  adminScopes,
  stats,
  users,
  useBengaliDigits,
}: AdminDashboardViewProps) {
  const canWriteUsers = adminScopes.includes(ADMIN_SCOPES.USERS_WRITE);
  const canResetPassword = adminScopes.includes(ADMIN_SCOPES.USERS_PASSWORD);
  const canEmailUsers = adminScopes.includes(ADMIN_SCOPES.USERS_EMAIL);
  const canDeleteUsers = adminScopes.includes(ADMIN_SCOPES.USERS_DELETE);
  const canViewSystem = adminScopes.includes(ADMIN_SCOPES.SYSTEM_READ);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<"ALL" | "ADMIN" | "USER">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "ACTIVE" | "SUSPENDED"
  >("ALL");

  const [editingUser, setEditingUser] = React.useState<AdminUserSummary | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editRole, setEditRole] = React.useState<"USER" | "ADMIN">("USER");
  const [editActive, setEditActive] = React.useState(true);
  const [editScopes, setEditScopes] = React.useState<AdminScope[]>([]);
  const [editBengaliDigits, setEditBengaliDigits] = React.useState(true);

  const [passwordTarget, setPasswordTarget] = React.useState<AdminUserSummary | null>(
    null
  );
  const [newPassword, setNewPassword] = React.useState("");
  const [requireChange, setRequireChange] = React.useState(true);

  const [deleteTarget, setDeleteTarget] = React.useState<AdminUserSummary | null>(
    null
  );
  const [statusTarget, setStatusTarget] = React.useState<AdminUserSummary | null>(
    null
  );
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [emailDialogOpen, setEmailDialogOpen] = React.useState(false);
  const [emailTarget, setEmailTarget] = React.useState<
    "SINGLE" | "ALL_ACTIVE" | "ALL"
  >("ALL_ACTIVE");
  const [emailUser, setEmailUser] = React.useState<AdminUserSummary | null>(null);
  const [emailSubject, setEmailSubject] = React.useState("");
  const [emailMessage, setEmailMessage] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  const filteredUsers = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (u.id === currentAdminId) return false;
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter === "ACTIVE" && !u.isActive) return false;
      if (statusFilter === "SUSPENDED" && u.isActive) return false;
      if (q) {
        const matchName = u.name.toLowerCase().includes(q);
        const matchEmail = u.email.toLowerCase().includes(q);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    });
  }, [users, currentAdminId, searchQuery, roleFilter, statusFilter]);

  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = filteredUsers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const openEditDialog = (u: AdminUserSummary) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditRole(u.role);
    setEditActive(u.isActive);
    setEditScopes(
      u.role === "ADMIN" && u.adminScopes.length > 0
        ? (u.adminScopes.filter((s) =>
            (ALL_ADMIN_SCOPES as string[]).includes(s)
          ) as AdminScope[])
        : u.role === "ADMIN"
          ? [...ALL_ADMIN_SCOPES]
          : []
    );
    setEditBengaliDigits(u.useBengaliDigits);
  };

  const toggleScope = (scope: AdminScope) => {
    setEditScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    startTransition(async () => {
      const res = await adminUpdateUserAction({
        userId: editingUser.id,
        name: editName,
        role: editRole,
        isActive: editActive,
        adminScopes: editRole === "ADMIN" ? editScopes : [],
        useBengaliDigits: editBengaliDigits,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "হালনাগাদ হয়েছে");
      setEditingUser(null);
    });
  };

  const handleConfirmToggleStatus = () => {
    if (!statusTarget) return;
    startTransition(async () => {
      const res = await adminToggleUserStatusAction(
        statusTarget.id,
        !statusTarget.isActive
      );
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "অবস্থা পরিবর্তন হয়েছে");
      setStatusTarget(null);
    });
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;
    startTransition(async () => {
      const res = await adminResetUserPasswordAction({
        userId: passwordTarget.id,
        newPassword,
        mustChangePassword: requireChange,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "পাসওয়ার্ড রিসেট হয়েছে");
      setPasswordTarget(null);
      setNewPassword("");
    });
  };

  const handleDeleteUser = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await adminDeleteUserAction(deleteTarget.id);
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "মুছে ফেলা হয়েছে");
      setDeleteTarget(null);
    });
  };

  const openEmailDialog = (user: AdminUserSummary | null) => {
    if (user) {
      setEmailTarget("SINGLE");
      setEmailUser(user);
    } else {
      setEmailTarget("ALL_ACTIVE");
      setEmailUser(null);
    }
    setEmailSubject("");
    setEmailMessage("");
    setEmailDialogOpen(true);
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await sendAdminEmailAction({
        target: emailTarget,
        userId: emailTarget === "SINGLE" ? emailUser?.id : undefined,
        subject: emailSubject,
        message: emailMessage,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "ইমেইল পাঠানো হয়েছে");
      setEmailDialogOpen(false);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <span>অ্যাডমিন প্যানেল</span>
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            সকল ব্যবহারকারীর তথ্য, রোল, স্কোপ এবং হিসাব পরিচালনা করুন
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEmailUsers && (
            <Button
              type="button"
              size="sm"
              onClick={() => openEmailDialog(null)}
            >
              <Mail className="h-4 w-4" />
              <span>ব্যবহারকারীদের ইমেইল</span>
            </Button>
          )}
          <div className="flex flex-wrap gap-1.5">
            {adminScopes.map((scope) => (
              <Badge key={scope} variant="outline" className="text-[11px]">
                {scope}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      {/* System KPIs */}
      {canViewSystem && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <Card>
            <CardContent className="p-3.5 sm:p-4">
              <p className="text-xs text-muted-foreground">মোট ব্যবহারকারী</p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                {formatDigits(stats.totalUsers, useBengaliDigits)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                সক্রিয় {formatDigits(stats.activeUsers, useBengaliDigits)} · স্থগিত{" "}
                {formatDigits(stats.suspendedUsers, useBengaliDigits)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5 sm:p-4">
              <p className="text-xs text-muted-foreground">মোট লেনদেন</p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                {formatDigits(stats.totalTransactions, useBengaliDigits)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                বাজেট {formatDigits(stats.totalBudgets, useBengaliDigits)}টি
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5 sm:p-4">
              <p className="text-xs text-muted-foreground">বাকি/দেনা রেকর্ড</p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                {formatDigits(stats.totalDues, useBengaliDigits)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                লক্ষ্য {formatDigits(stats.totalGoals, useBengaliDigits)}টি
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5 sm:p-4">
              <p className="text-xs text-muted-foreground">বিনিয়োগ ও পুনরাবৃত্ত</p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                {formatDigits(stats.totalInvestments, useBengaliDigits)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                পুনরাবৃত্ত {formatDigits(stats.totalRecurringRules, useBengaliDigits)}টি
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid gap-2.5 p-3.5 sm:grid-cols-3 sm:p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="নাম বা ইমেইল দিয়ে খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={roleFilter}
            onValueChange={(v) => setRoleFilter(v as "ALL" | "ADMIN" | "USER")}
          >
            <SelectTrigger>
              <SelectValue placeholder="রোল ফিল্টার" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">সকল রোল</SelectItem>
              <SelectItem value="ADMIN">অ্যাডমিন</SelectItem>
              <SelectItem value="USER">সাধারণ ব্যবহারকারী</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setStatusFilter(v as "ALL" | "ACTIVE" | "SUSPENDED")
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="স্ট্যাটাস ফিল্টার" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">সকল স্ট্যাটাস</SelectItem>
              <SelectItem value="ACTIVE">সক্রিয়</SelectItem>
              <SelectItem value="SUSPENDED">স্থগিত</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Users List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <span>
              ব্যবহারকারী তালিকা ({formatDigits(filteredUsers.length, useBengaliDigits)})
            </span>
          </CardTitle>
          <CardDescription>
            যেকোনো ব্যবহারকারীর সম্পূর্ণ হিসাব দেখতে &ldquo;বিস্তারিত&rdquo; বাটনে ক্লিক করুন
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {filteredUsers.length === 0 ? (
            <div className="rounded-xl bg-secondary/40 p-6 text-center text-sm text-muted-foreground">
              কোনো ব্যবহারকারী পাওয়া যায়নি।
            </div>
          ) : (
            <>
              {pagedUsers.map((u) => {
              const isSelf = u.id === currentAdminId;
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-bold">{u.name}</span>
                      <Badge
                        variant={u.role === "ADMIN" ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {u.role === "ADMIN" ? "অ্যাডমিন" : "ব্যবহারকারী"}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={
                          u.isActive
                            ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                            : "border-rose-500/40 text-rose-700 dark:text-rose-300"
                        }
                      >
                        {u.isActive ? "সক্রিয়" : "স্থগিত"}
                      </Badge>
                      {isSelf && (
                        <Badge variant="outline" className="text-[10px]">
                          আপনি
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {u.email} · যোগদান:{" "}
                      {formatDhakaDate(u.createdAt, useBengaliDigits)}
                    </p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        আয়:{" "}
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {formatBDT(u.totals.incomeMinor, useBengaliDigits)}
                        </strong>
                      </span>
                      <span>
                        ব্যয়:{" "}
                        <strong className="text-rose-700 dark:text-rose-400">
                          {formatBDT(u.totals.expenseMinor, useBengaliDigits)}
                        </strong>
                      </span>
                      <span>
                        লেনদেন: {formatDigits(u.counts.transactions, useBengaliDigits)}
                      </span>
                      <span>
                        বাকি/দেনা: {formatDigits(u.counts.dueRecords, useBengaliDigits)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                      <Link href={`/admin/users/${u.id}`} prefetch={false}>
                        <Eye className="h-3.5 w-3.5" />
                        <span>বিস্তারিত</span>
                      </Link>
                    </Button>
                    {canWriteUsers && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => openEditDialog(u)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>সম্পাদনা</span>
                      </Button>
                    )}
                    {canWriteUsers && !isSelf && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        className="h-8 px-2.5 text-xs"
                        onClick={() => setStatusTarget(u)}
                      >
                        {u.isActive ? (
                          <>
                            <Ban className="h-3.5 w-3.5 text-amber-600" />
                            <span>স্থগিত</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>সক্রিয়</span>
                          </>
                        )}
                      </Button>
                    )}
                    {canResetPassword && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label="পাসওয়ার্ড রিসেট"
                        title="পাসওয়ার্ড রিসেট"
                        onClick={() => {
                          setPasswordTarget(u);
                          setNewPassword("");
                          setRequireChange(true);
                        }}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canEmailUsers && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-sky-600 hover:bg-sky-500/10 dark:text-sky-400"
                        aria-label="ইমেইল পাঠান"
                        title="ইমেইল পাঠান"
                        onClick={() => openEmailDialog(u)}
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canDeleteUsers && !isSelf && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                        aria-label="ব্যবহারকারী মুছুন"
                        title="ব্যবহারকারী মুছুন"
                        onClick={() => setDeleteTarget(u)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
              <PaginationControls
                totalItems={filteredUsers.length}
                page={safePage}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(n) => {
                  setPageSize(n);
                  setPage(1);
                }}
                useBengaliDigits={useBengaliDigits}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Edit User / Scopes Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(o) => !o && setEditingUser(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>ব্যবহারকারী সম্পাদনা</DialogTitle>
            <DialogDescription>{editingUser?.email}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveUser} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-edit-name">নাম</Label>
              <Input
                id="admin-edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>রোল</Label>
                <Select
                  value={editRole}
                  disabled={editingUser?.id === currentAdminId}
                  onValueChange={(v) => {
                    const nextRole = v as "USER" | "ADMIN";
                    setEditRole(nextRole);
                    if (nextRole === "ADMIN" && editScopes.length === 0) {
                      setEditScopes([...ALL_ADMIN_SCOPES]);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">ব্যবহারকারী (USER)</SelectItem>
                    <SelectItem value="ADMIN">অ্যাডমিন (ADMIN)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>অ্যাকাউন্ট অবস্থা</Label>
                <div className="flex h-10 items-center justify-between rounded-xl border border-border px-3">
                  <span className="text-xs font-medium">
                    {editActive ? "সক্রিয়" : "স্থগিত"}
                  </span>
                  <Switch
                    checked={editActive}
                    disabled={editingUser?.id === currentAdminId}
                    onCheckedChange={setEditActive}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <Label htmlFor="admin-edit-bn" className="text-sm">
                বাংলা সংখ্যা প্রদর্শন
              </Label>
              <Switch
                id="admin-edit-bn"
                checked={editBengaliDigits}
                onCheckedChange={setEditBengaliDigits}
              />
            </div>

            {editRole === "ADMIN" && (
              <div className="space-y-2 rounded-xl border border-border p-3">
                <Label className="text-sm font-semibold">অ্যাডমিন স্কোপসমূহ</Label>
                <div className="space-y-2">
                  {ALL_ADMIN_SCOPES.map((scope) => {
                    const checked = editScopes.includes(scope);
                    const lockedSelfScope =
                      editingUser?.id === currentAdminId &&
                      scope === ADMIN_SCOPES.USERS_WRITE;
                    return (
                      <div
                        key={scope}
                        className="flex items-start justify-between gap-3 rounded-lg bg-secondary/40 p-2.5"
                      >
                        <div className="space-y-0.5">
                          <div className="text-xs font-semibold">
                            {ADMIN_SCOPE_META[scope].label}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {ADMIN_SCOPE_META[scope].description}
                          </div>
                        </div>
                        <Switch
                          checked={checked}
                          disabled={lockedSelfScope}
                          onCheckedChange={() => toggleScope(scope)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingUser(null)}
              >
                বাতিল
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>সংরক্ষণ করুন</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog
        open={!!passwordTarget}
        onOpenChange={(o) => !o && setPasswordTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>পাসওয়ার্ড রিসেট</DialogTitle>
            <DialogDescription>{passwordTarget?.email}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-new-pass">নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</Label>
              <Input
                id="admin-new-pass"
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <Label htmlFor="admin-must-change" className="text-xs">
                পরবর্তী লগইনে পাসওয়ার্ড পরিবর্তনের সতর্কতা দেখান
              </Label>
              <Switch
                id="admin-must-change"
                checked={requireChange}
                onCheckedChange={setRequireChange}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPasswordTarget(null)}
              >
                বাতিল
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>পাসওয়ার্ড সেট করুন</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Send Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ব্যবহারকারীকে ইমেইল পাঠান</DialogTitle>
            <DialogDescription>
              {emailTarget === "SINGLE" && emailUser
                ? `প্রাপক: ${emailUser.name} (${emailUser.email})`
                : "Gmail SMTP (Nodemailer) ব্যবহার করে ইমেইল পাঠানো হবে"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendEmail} className="space-y-4">
            {emailTarget !== "SINGLE" && (
              <div className="space-y-1.5">
                <Label>প্রাপক গ্রুপ</Label>
                <Select
                  value={emailTarget}
                  onValueChange={(v) =>
                    setEmailTarget(v as "ALL_ACTIVE" | "ALL")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL_ACTIVE">সকল সক্রিয় ব্যবহারকারী</SelectItem>
                    <SelectItem value="ALL">সকল ব্যবহারকারী (স্থগিতসহ)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="admin-email-subject">বিষয়</Label>
              <Input
                id="admin-email-subject"
                placeholder="যেমন: গুরুত্বপূর্ণ নোটিশ"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-email-message">বার্তা</Label>
              <Textarea
                id="admin-email-message"
                rows={5}
                placeholder="আপনার বার্তা লিখুন..."
                value={emailMessage}
                onChange={(e) => setEmailMessage(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEmailDialogOpen(false)}
              >
                বাতিল
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>ইমেইল পাঠান</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Enable / Disable User Confirmation */}
      <AlertDialog
        open={!!statusTarget}
        onOpenChange={(o) => !o && setStatusTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.isActive
                ? "ব্যবহারকারীকে স্থগিত করবেন?"
                : "ব্যবহারকারীকে সক্রিয় করবেন?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.isActive
                ? `“${statusTarget?.name}” (${statusTarget?.email}) স্থগিত করলে তিনি আর লগইন বা অ্যাপ ব্যবহার করতে পারবেন না।`
                : `“${statusTarget?.name}” (${statusTarget?.email}) পুনরায় সক্রিয় করলে তিনি আবার লগইন করতে পারবেন।`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmToggleStatus}
              disabled={isPending}
              className={
                statusTarget?.isActive
                  ? "bg-amber-600 text-white hover:bg-amber-700"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : statusTarget?.isActive ? (
                "হ্যাঁ, স্থগিত করুন"
              ) : (
                "হ্যাঁ, সক্রিয় করুন"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete User Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ব্যবহারকারী মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget?.name}&rdquo; ({deleteTarget?.email}) এবং তার সকল
              লেনদেন, বাকি/দেনা, বিনিয়োগ ও বাজেট স্থায়ীভাবে মুছে যাবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              disabled={isPending}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "হ্যাঁ, মুছে ফেলুন"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
