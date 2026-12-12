import Link from "next/link";
import { notFound } from "next/navigation";
import { getModel } from "@/lib/admin/models";
import { SavedNote } from "@/components/admin/SavedNote";
import { button } from "@/components/admin/kit";

export default async function ModelIndex({ params }: { params: Promise<{ model: string }> }) {
  const { model: slug } = await params;
  const model = getModel(slug);
  if (!model) notFound();

  return (
    <>
      <SavedNote model={model.slug} />
      <div className="hidden min-h-[70dvh] flex-col items-center justify-center gap-4 px-10 text-center lg:flex">
        <p className="text-[17px] text-adm-soft">Pick a {model.singular} to edit.</p>
        <Link href={`/admin/content/${model.slug}/new`} className={button.ghost}>
          New {model.singular}
        </Link>
      </div>
    </>
  );
}
