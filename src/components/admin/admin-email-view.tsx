"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { sendAdminEmailAction } from "@/actions/admin";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface EmailUserOption {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  isActive: boolean;
}

export function AdminEmailView({ users }: { users: EmailUserOption[] }) {
  const [target, setTarget] = React.useState<"SINGLE" | "ALL_ACTIVE" | "ALL">(
    "ALL_ACTIVE"
  );
  const [selectedUserId, setSelectedUserId] = React.useState<string>(
    users.find((u) => u.role === "USER")?.id ?? users[0]?.id ?? ""
  );
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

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
        return;
      }
      toast.success(res.message ?? "ইমেইল পাঠানো হয়েছে");
      setSubject("");
      setMessage("");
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
    </div>
  );
}
