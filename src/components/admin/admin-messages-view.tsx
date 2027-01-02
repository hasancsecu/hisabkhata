"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCheck,
  Inbox,
  Loader2,
  Mail,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminDeleteContactMessageAction,
  adminUpdateContactMessageStatusAction,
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
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_SCOPES, type AdminScope } from "@/lib/admin-scopes";
import type { AdminContactMessageItem } from "@/lib/admin-data";
import { formatDigits } from "@/lib/currency";
import { formatDhakaDate, formatDhakaTime } from "@/lib/timezone";

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  UNREAD: {
    label: "অপঠিত",
    className:
      "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  READ: {
    label: "পঠিত",
    className: "border-border text-muted-foreground",
  },
  REPLIED: {
    label: "উত্তর দেওয়া হয়েছে",
    className:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
};

export function AdminMessagesView({
  adminScopes,
  messages,
  useBengaliDigits,
}: {
  adminScopes: AdminScope[];
  messages: AdminContactMessageItem[];
  useBengaliDigits: boolean;
}) {
  const router = useRouter();
  const canWrite = adminScopes.includes(ADMIN_SCOPES.USERS_WRITE);
  const canEmail = adminScopes.includes(ADMIN_SCOPES.USERS_EMAIL);
  const canDelete = adminScopes.includes(ADMIN_SCOPES.USERS_DATA);

  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "UNREAD" | "READ" | "REPLIED"
  >("ALL");

  const [replyTarget, setReplyTarget] =
    React.useState<AdminContactMessageItem | null>(null);
  const [replySubject, setReplySubject] = React.useState("");
  const [replyMessage, setReplyMessage] = React.useState("");

  const [deleteTarget, setDeleteTarget] =
    React.useState<AdminContactMessageItem | null>(null);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [isPending, startTransition] = React.useTransition();

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
      if (q) {
        const matchName = m.senderName.toLowerCase().includes(q);
        const matchEmail = m.senderEmail.toLowerCase().includes(q);
        const matchSubject = m.subject.toLowerCase().includes(q);
        const matchMsg = m.message.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchSubject && !matchMsg) return false;
      }
      return true;
    });
  }, [messages, query, statusFilter]);

  React.useEffect(() => {
    setPage(1);
  }, [query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedMessages = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const unreadCount = messages.filter((m) => m.status === "UNREAD").length;

  const handleMarkStatus = (
    id: string,
    status: "UNREAD" | "READ" | "REPLIED"
  ) => {
    startTransition(async () => {
      const res = await adminUpdateContactMessageStatusAction(id, status);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "হালনাগাদ হয়েছে");
        router.refresh();
      }
    });
  };

  const openReply = (m: AdminContactMessageItem) => {
    setReplyTarget(m);
    setReplySubject(`উত্তর: ${m.subject}`);
    setReplyMessage("");
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget?.userId) return;
    startTransition(async () => {
      const res = await sendAdminEmailAction({
        target: "SINGLE",
        userId: replyTarget.userId ?? undefined,
        subject: replySubject,
        message: replyMessage,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (canWrite) {
        await adminUpdateContactMessageStatusAction(replyTarget.id, "REPLIED");
      }
      toast.success(res.message ?? "উত্তর পাঠানো হয়েছে");
      setReplyTarget(null);
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await adminDeleteContactMessageAction(deleteTarget.id);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "মুছে ফেলা হয়েছে");
        router.refresh();
      }
      setDeleteTarget(null);
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2 text-xs">
          <Link href="/admin" prefetch={false}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>অ্যাডমিন প্যানেলে ফিরুন</span>
          </Link>
        </Button>
        <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <Inbox className="h-6 w-6 text-primary" />
          <span>ব্যবহারকারীর বার্তা</span>
          {unreadCount > 0 && (
            <Badge className="text-xs">
              {formatDigits(unreadCount, useBengaliDigits)} অপঠিত
            </Badge>
          )}
        </h2>
        <p className="text-xs text-muted-foreground sm:text-sm">
          যোগাযোগ ফর্ম থেকে ব্যবহারকারীদের পাঠানো মতামত ও সহায়তার অনুরোধ
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-2.5 p-3.5 sm:grid-cols-2 sm:p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="নাম, ইমেইল, বিষয় বা বার্তা খুঁজুন..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setStatusFilter(v as "ALL" | "UNREAD" | "READ" | "REPLIED")
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="অবস্থা ফিল্টার" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">সকল বার্তা</SelectItem>
              <SelectItem value="UNREAD">অপঠিত</SelectItem>
              <SelectItem value="READ">পঠিত</SelectItem>
              <SelectItem value="REPLIED">উত্তর দেওয়া হয়েছে</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Messages List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            বার্তা তালিকা ({formatDigits(filtered.length, useBengaliDigits)})
          </CardTitle>
          <CardDescription>
            সর্বশেষ ১০০টি যোগাযোগ বার্তা এখানে দেখানো হচ্ছে
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl bg-secondary/40 p-6 text-center text-sm text-muted-foreground">
              কোনো বার্তা পাওয়া যায়নি।
            </div>
          ) : (
            <>
              {pagedMessages.map((m) => {
              const badge = STATUS_BADGE[m.status] ?? STATUS_BADGE.UNREAD;
              return (
                <div
                  key={m.id}
                  className="space-y-2.5 rounded-xl border border-border/70 bg-background/60 p-3.5 sm:p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {m.userId ? (
                          <Link
                            href={`/admin/users/${m.userId}`}
                            prefetch={false}
                            className="text-sm font-bold hover:text-primary hover:underline"
                          >
                            {m.senderName}
                          </Link>
                        ) : (
                          <span className="text-sm font-bold">{m.senderName}</span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          ({m.senderEmail})
                        </span>
                        <Badge variant="outline" className={badge.className}>
                          {badge.label}
                        </Badge>
                      </div>
                      <div className="text-sm font-semibold text-foreground">
                        {m.subject}
                      </div>
                    </div>

                    <div className="shrink-0 text-left text-[11px] text-muted-foreground sm:text-right">
                      <div className="font-medium text-foreground">
                        {formatDhakaDate(m.createdAt, useBengaliDigits)}
                      </div>
                      <div>{formatDhakaTime(m.createdAt, useBengaliDigits)}</div>
                    </div>
                  </div>

                  <p className="whitespace-pre-wrap rounded-lg bg-secondary/40 p-3 text-xs leading-relaxed text-foreground sm:text-sm">
                    {m.message}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {canEmail && m.userId && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => openReply(m)}
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>ইমেইলে উত্তর দিন</span>
                      </Button>
                    )}
                    {canWrite && m.status === "UNREAD" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs"
                        disabled={isPending}
                        onClick={() => handleMarkStatus(m.id, "READ")}
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>পঠিত হিসেবে চিহ্নিত করুন</span>
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="ml-auto h-8 text-xs text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                        onClick={() => setDeleteTarget(m)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>মুছুন</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
              <PaginationControls
                totalItems={filtered.length}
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

      {/* Reply Dialog */}
      <Dialog open={!!replyTarget} onOpenChange={(o) => !o && setReplyTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ইমেইলে উত্তর দিন</DialogTitle>
            <DialogDescription>
              প্রাপক: {replyTarget?.senderName} ({replyTarget?.senderEmail})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendReply} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reply-subject">বিষয়</Label>
              <Input
                id="reply-subject"
                value={replySubject}
                onChange={(e) => setReplySubject(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reply-message">উত্তর</Label>
              <Textarea
                id="reply-message"
                rows={5}
                placeholder="আপনার উত্তর লিখুন..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReplyTarget(null)}
              >
                বাতিল
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>উত্তর পাঠান</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>বার্তাটি মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget?.subject}&rdquo; স্থায়ীভাবে মুছে যাবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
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
