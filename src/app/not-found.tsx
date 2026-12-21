import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
        <SearchX className="h-7 w-7" />
      </span>
      <h1 className="mt-4 text-2xl font-bold">পৃষ্ঠাটি পাওয়া যায়নি</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি হয়তো সরানো হয়েছে অথবা ঠিকানাটি সঠিক নয়।
      </p>
      <Button asChild className="mt-6">
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          <span>ড্যাশবোর্ডে ফিরে যান</span>
        </Link>
      </Button>
    </div>
  );
}
