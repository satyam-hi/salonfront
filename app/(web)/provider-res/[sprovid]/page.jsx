import { redirect } from "next/navigation";

export default async function LegacyProviderDetailPage({ params }) {
  const { sprovid } = await params;
  redirect(`/partners/${sprovid}`);
}
