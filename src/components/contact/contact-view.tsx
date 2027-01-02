"use client";

import * as React from "react";
import { CheckCircle2, LifeBuoy, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { sendContactMessageAction } from "@/actions/contact";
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
import { Textarea } from "@/components/ui/textarea";

interface ContactViewProps {
  userName: string;
  userEmail: string;
}

export function ContactView({ userName, userEmail }: ContactViewProps) {
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [sentSuccess, setSentSuccess] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSentSuccess(false);

    startTransition(async () => {
      const res = await sendContactMessageAction({ subject, message });
      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "বার্তা পাঠানো হয়েছে");
      setSubject("");
      setMessage("");
      setSentSuccess(true);
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <LifeBuoy className="h-6 w-6 text-primary" />
          <span>যোগাযোগ ও সহায়তা</span>
        </h2>
        <p className="text-xs text-muted-foreground sm:text-sm">
          আপনার মতামত, পরামর্শ বা কোনো সহায়তার প্রয়োজন হলে সরাসরি আমাদের জানান
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>অ্যাডমিনকে বার্তা পাঠান</CardTitle>
          <CardDescription>
            প্রেরক: {userName} ({userEmail}) — উত্তর আপনার এই ইমেইলে পাঠানো হবে
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {sentSuccess && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-800 dark:text-emerald-300 sm:text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  আপনার বার্তা সফলভাবে পাঠানো হয়েছে। শীঘ্রই ইমেইলে উত্তর পাবেন।
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="contact-subject">বিষয়</Label>
              <Input
                id="contact-subject"
                placeholder="যেমন: নতুন ফিচারের পরামর্শ / অ্যাকাউন্ট সহায়তা"
                value={subject}
                aria-invalid={!!fieldErrors.subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) {
                    setFieldErrors((p) => ({ ...p, subject: "" }));
                  }
                }}
                maxLength={150}
              />
              {fieldErrors.subject && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.subject}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-message">আপনার বার্তা</Label>
              <Textarea
                id="contact-message"
                rows={6}
                placeholder="বিস্তারিত লিখুন..."
                value={message}
                aria-invalid={!!fieldErrors.message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) {
                    setFieldErrors((p) => ({ ...p, message: "" }));
                  }
                }}
                maxLength={3000}
              />
              {fieldErrors.message && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.message}
                </p>
              )}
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
                  <span>বার্তা পাঠান</span>
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
