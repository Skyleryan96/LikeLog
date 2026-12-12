import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "/LikeLog/",
  build: {
    rollupOptions: {
      output: {
        manualChunks: { charts: ["recharts"], storage: ["dexie", "zod"] },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      manifestFilename: "manifest.json",
      registerType: "autoUpdate",
      includeAssets: ["icon180.png"],
      manifest: {
        lang: "zh-CN",
        name: "LikeLog · 赞迹",
        short_name: "LikeLog",
        display: "standalone",
        scope: "/LikeLog/",
        start_url: "/LikeLog/",
        background_color: "#080e1a",
        theme_color: "#080e1a",
        icons: [192, 512].map((n) => ({
          src: "/LikeLog/icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.js",
      injectManifest: { globPatterns: ["**/*.{html,js,css,png,json}"] },
    }),
  ],
});
