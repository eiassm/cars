import type { Metadata } from "next";
import { BoothPreview } from "./BoothPreview";

export const metadata: Metadata = { title: "Standard booth · preview", robots: { index: false } };

export default function Page() {
  return <BoothPreview />;
}
