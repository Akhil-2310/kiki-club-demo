// MapLibre runs map rendering in a Web Worker that Turbopack can't bundle, so serve it from /public.
// Runs on `npm install` (postinstall) so the worker always matches the installed maplibre-gl version.
import { cpSync, mkdirSync } from "node:fs";

mkdirSync("public/maplibre", { recursive: true });
cpSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre/maplibre-gl-worker.mjs");
console.log("✓ Copied MapLibre worker to public/maplibre");
