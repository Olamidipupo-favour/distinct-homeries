import { Suspense } from "react";
export const instant = false;

import ReconClient from "./recon-client";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading…</div>}>
      <ReconClient />
    </Suspense>
  );
}
