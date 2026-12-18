import Link from "next/link";
import { Container } from "@/components/Section";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="flex flex-1 items-center py-24 outline-none">
      <Container className="flex flex-col items-start gap-8">
        <p className="eyebrow">404</p>
        <h1 className="display">
          Nothing <span className="hl">here.</span>
        </h1>
        <p className="max-w-xl text-text-2">That page doesn’t exist, or it moved.</p>
        <Link href="/" className="btn btn-primary">
          Back to the homepage
        </Link>
      </Container>
    </main>
  );
}
