import { CommentsSection } from "@/components/CommentsSection";
import { getComments } from "@/lib/content";
import type { Post } from "@/lib/posts-types";

/** Comments under a published post. Hidden entirely when comments are off and there is nothing to show. */
export async function Comments({ post }: { post: Post }) {
  const comments = await getComments(post.id);
  return <CommentsSection slug={post.slug} comments={comments} open={post.commentsEnabled} />;
}
