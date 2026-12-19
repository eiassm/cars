import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    // Arabic is the primary language of the site.
    return [
      { source: "/", destination: "/ar", permanent: false },
      // The gold 3D plan was retired; the interactive plan lives at /[lang]/ev.
      { source: "/:lang(ar|en)/floor-plan", destination: "/:lang/ev", permanent: true },
      // Booth sales moved off the public site (private dealer kit at /:lang/dealer-kit).
      { source: "/:lang(ar|en)/booths", destination: "/:lang", permanent: false },
      { source: "/:lang(ar|en)/banks", destination: "/:lang/experience#finance", permanent: false },
    ];
  },
};

export default nextConfig;
