"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Search,
  Send,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { sendAdminEmailAction } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import type { AdminEmailLogItem } from "@/lib/admin-data";
import { formatDigits } from "@/lib/currency";
import { formatDhakaDate, formatDhakaTime } from "@/lib/timezone";

interface EmailUserOption {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  isActive: boolean;
}

const TARGET_LABELS: Record<string, string> = {
  SINGLE: "একক",
  ALL_ACTIVE: "সকল সক্রিয়",
  ALL: "সকল ব্যবহারকারী",
};

export function AdminEmailView({
  users,
  logs,
  useBengaliDigits,
}: {
  users: EmailUserOption[];
  logs: AdminEmailLogItem[];
  useBengaliDigits: boolean;
}) {
  const router = useRouter();
  const [target, setTarget] = React.useState<"SINGLE" | "ALL_ACTIVE" | "ALL">(
    "ALL_ACTIVE"
  );
  const [selectedUserId, setSelectedUserId] = React.useState<string>(
    users.find((u) => u.role === "USER")?.id ?? users[0]?.id ?? ""
  );
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [historyQuery, setHistoryQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [isPending, startTransition] = React.useTransition();

  const filteredLogs = React.useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.recipientName.toLowerCase().includes(q) ||
        l.recipientEmail.toLowerCase().includes(q) ||
        l.subject.toLowerCase().includes(q)
    );
  }, [logs, historyQuery]);

  React.useEffect(() => {
    setPage(1);
  }, [historyQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = filteredLogs.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await sendAdminEmailAction({
        target,
        userId: target === "SINGLE" ? selectedUserId : undefined,
        subject,
        message,
      });
      if (!res.ok) {
        toast.error(res.error);
        router.refresh();
        return;
      }
      toast.success(res.message ?? "ইমেইল পাঠানো হয়েছে");
      setSubject("");
      setMessage("");
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2 text-xs">
            <Link href="/admin" prefetch={false}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>অ্যাডমিন প্যানেলে ফিরুন</span>
            </Link>
          </Button>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <Mail className="h-6 w-6 text-primary" />
            <span>ব্যবহারকারীদের ইমেইল পাঠান</span>
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Gmail SMTP (Nodemailer)-এর মাধ্যমে একক বা সকল ব্যবহারকারীকে ইমেইল পাঠান
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>নতুন ইমেইল</CardTitle>
          <CardDescription>
            প্রাপক নির্বাচন করে বিষয় ও বার্তা লিখুন
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>প্রাপক</Label>
                <Select
                  value={target}
                  onValueChange={(v) =>
                    setTarget(v as "SINGLE" | "ALL_ACTIVE" | "ALL")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL_ACTIVE">সকল সক্রিয় ব্যবহারকারী</SelectItem>
                    <SelectItem value="ALL">সকল ব্যবহারকারী (স্থগিতসহ)</SelectItem>
                    <SelectItem value="SINGLE">নির্দিষ্ট একজন ব্যবহারকারী</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {target === "SINGLE" && (
                <div className="space-y-1.5">
                  <Label>ব্যবহারকারী নির্বাচন করুন</Label>
                  <Select
                    value={selectedUserId}
                    onValueChange={setSelectedUserId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="ব্যবহারকারী নির্বাচন করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-page-email-subject">বিষয়</Label>
              <Input
                id="admin-page-email-subject"
                placeholder="যেমন: গুরুত্বপূর্ণ নোটিশ"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-page-email-message">বার্তা</Label>
              <Textarea
                id="admin-page-email-message"
                rows={6}
                placeholder="আপনার বার্তা লিখুন..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>পাঠানো হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>ইমেইল পাঠান</span>
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Email Sending History */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Clock className="h-4 w-4 text-primary" />
              <span>
                ইমেইল পাঠানোর ইতিহাস ({formatDigits(filteredLogs.length, useBengaliDigits)})
              </span>
            </CardTitle>
            <CardDescription>
              কাকে এবং কখন ইমেইল পাঠানো হয়েছে তার সর্বশেষ ১০০টি রেকর্ড
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="নাম, ইমেইল বা বিষয় খুঁজুন..."
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {filteredLogs.length === 0 ? (
            <div className="rounded-xl bg-secondary/40 p-6 text-center text-sm text-muted-foreground">
              এখনো কোনো ইমেইল পাঠানোর ইতিহাস নেই।
            </div>
          ) : (
            <>
              {pagedLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-2 rounded-xl border border-border/70 bg-background/60 p-3.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold">
                      {log.recipientName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      ({log.recipientEmail})
                    </span>
                    {log.status === "SENT" ? (
                      <Badge
                        variant="outline"
                        className="gap-1 border-emerald-500/40 text-[10px] text-emerald-700 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        সফল
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 border-rose-500/40 text-[10px] text-rose-700 dark:text-rose-300"
                      >
                        <XCircle className="h-3 w-3" />
                        ব্যর্থ
                      </Badge>
                    )}
                    <Badge variant="secondary" className="text-[10px]">
                      {TARGET_LABELS[log.targetMode] ?? log.targetMode}
                    </Badge>
                  </div>
                  <div className="text-xs font-medium text-foreground">
                    বিষয়: {log.subject}
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {log.message}
                  </p>
                  {log.errorMessage && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      ত্রুটি: {log.errorMessage}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-left text-[11px] text-muted-foreground sm:text-right">
                  <div className="font-medium text-foreground">
                    {formatDhakaDate(log.createdAt, useBengaliDigits)}
                  </div>
                  <div>{formatDhakaTime(log.createdAt, useBengaliDigits)}</div>
                  <div>প্রেরক: {log.sentByName}</div>
                </div>
              </div>
            ))}
              <PaginationControls
                totalItems={filteredLogs.length}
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
    </div>
  );
}
