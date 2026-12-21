import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "পাসওয়ার্ড ভুলে গেছেন",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
