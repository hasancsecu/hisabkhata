import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ContactView } from "@/components/contact/contact-view";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "যোগাযোগ ও সহায়তা",
};

export default async function ContactPage() {
  const user = await requireUser();
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  return (
    <ContactView
      userName={user.name}
      userEmail={user.email}
    />
  );
}
