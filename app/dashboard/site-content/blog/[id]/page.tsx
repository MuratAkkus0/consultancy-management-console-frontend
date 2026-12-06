import BlogPostForm from "@/components/site-content/admin/BlogPostForm";

export default async function SiteContentEditPostRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BlogPostForm key={id} postId={id} />;
}
