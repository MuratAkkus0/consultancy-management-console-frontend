import PageEditor from "@/components/site-content/admin/PageEditor";

export default async function SiteContentPageEditorRoute({ params }: { params: Promise<{ pageKey: string }> }) {
  const { pageKey } = await params;
  return <PageEditor pageKey={pageKey} />;
}
