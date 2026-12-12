import type { Metadata } from "next";
import { getSiteContent } from "@/lib/data";
import { SpecsPage } from "@/components/specs/SpecsPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tech Specs",
  description: "Projects, experience, credentials, security practices and skills on one page.",
  alternates: { canonical: "/specs" },
};

export default async function Page() {
  const content = await getSiteContent();
  return <SpecsPage content={content} />;
}
