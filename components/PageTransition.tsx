import { ViewTransition, type ReactNode } from "react";
import "./page-transition.css";

/**
 * A short fade between public pages. In-app links (next/link) go through React's ViewTransition;
 * plain links such as the header's "/#work" load a new document, which the CSS file covers.
 * Browsers without support, and visitors who ask for less motion, simply get the new page.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
