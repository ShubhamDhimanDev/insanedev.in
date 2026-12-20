import { PageHead } from "../../../_components/bits";
import { PostForm } from "../PostForm";
import { requireAdmin } from "@/lib/server/auth";
import { listMedia } from "@/lib/server/media";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function NewPost() {
  await requireAdmin();
  const media = (await listMedia()).map(({ url, alt, note, filename }) => ({ url, alt, note, filename }));
  return (
    <>
      <PageHead title="New post">Save as a draft first, publish when you are happy with it.</PageHead>
      <PostForm media={media} />
    </>
  );
}
