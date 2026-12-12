import { notFound } from "next/navigation";
import { getModel } from "@/lib/admin/models";
import { createClient } from "@/lib/supabase/server";
import { RecordList, type Row } from "@/components/admin/RecordList";

/** The list beside every page of one content type, so switching records keeps your place. */
export default async function ModelLayout({ children, params }: { children: React.ReactNode; params: Promise<{ model: string }> }) {
  const { model: slug } = await params;
  const model = getModel(slug);
  if (!model) notFound();

  const supabase = await createClient();
  const { data: rows, error } = await supabase.from(model.table).select("*").order(model.orderBy, { ascending: true });

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <RecordList model={model} rows={(rows ?? []) as Row[]} error={error?.message} />
      <div className="order-first min-w-0 lg:order-none">{children}</div>
    </div>
  );
}
