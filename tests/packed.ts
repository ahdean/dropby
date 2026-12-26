import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

/** A data file from public/ by its plain name ("public/health/burden.json"): they're kept zipped (src/lib/packed.ts). */
export const readPacked = <T>(path: string): T => JSON.parse(gunzipSync(readFileSync(`${path}.gz`)).toString("utf8")) as T;
