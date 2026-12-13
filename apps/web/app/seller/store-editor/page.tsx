import type { Metadata } from "next";
import StoreEditor from "@/components/seller/store-customization/store-editor";

export const metadata: Metadata = {
  title: "Store Editor | Marketly",
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    storeId?: string;
    template?: string;
    preset?: string;
  }>;
}) {
  const query = await searchParams;

  return (
    <StoreEditor
      storeId={typeof query.storeId === "string" ? query.storeId : ""}
      template={typeof query.template === "string" ? query.template : undefined}
      preset={typeof query.preset === "string" ? query.preset : undefined}
    />
  );
}
