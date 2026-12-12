import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { canonicalSlug, getProjectPage, isAliasSlug } from "@/lib/data";
import { ProjectPage } from "@/components/project/ProjectPage";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = isAliasSlug(slug) ? null : await getProjectPage(slug);
  if (!data) return { title: "Project not found" };
  const { project: p } = data;
  return {
    title: p.title,
    description: p.tagline,
    alternates: { canonical: `/projects/${slug}` },
    openGraph: { type: "article", title: p.title, description: p.tagline },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (isAliasSlug(slug)) permanentRedirect(`/projects/${canonicalSlug(slug)}`);
  const data = await getProjectPage(slug);
  if (!data) notFound();
  return <ProjectPage {...data} />;
}
