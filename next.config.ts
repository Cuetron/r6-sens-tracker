import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Every image is served as the file in public/, never resized by Vercel.
    // Vercel's Image Optimization is billed per transformation (Hobby includes
    // 5K a month), and 166 player photos in several widths would use that up.
    // Instead the files are already cut to the sizes the pages show:
    //   public/players/*.webp         player photos, at most 800px tall
    //   public/players/thumbs/*.webp  128px headshots for the player list
    //   public/teams/*.png            team logos, at most 320px
    //   public/teams/sm/*.png         112px team logos for lists
    // scripts/import-player-photos.mjs and scripts/fetch-team-logos.mjs make
    // these sizes for new images.
    unoptimized: true,
  },
};

export default nextConfig;
