import { themeScript } from "@/lib/theme";

/** Inline pre-paint script. Render once, inside <head> of the root layout. */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: themeScript }} />;
}
