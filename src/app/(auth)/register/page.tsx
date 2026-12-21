import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "নতুন অ্যাকাউন্ট",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
