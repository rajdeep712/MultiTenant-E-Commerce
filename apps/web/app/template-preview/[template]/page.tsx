import type { Metadata } from "next";
import { TemplatePreview } from "@/components/storefront/template-preview";

export const metadata: Metadata = {
  title: "Template Preview | Marketly",
  robots: { index: false, follow: false },
};

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ template: string }>;
  searchParams: Promise<{ preset?: string }>;
}) {
  const { template } = await params;
  const query = await searchParams;

  return (
    <TemplatePreview
      template={template}
      preset={typeof query.preset === "string" ? query.preset : undefined}
    />
  );
}
