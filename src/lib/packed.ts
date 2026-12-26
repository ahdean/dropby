/**
 * The app's bigger data files (the city, its homes, the health tab's records:
 * public/sf-city, public/sf-homes, public/health) are kept zipped, as
 * name.json.gz, and unzipped here in the browser. Vercel keeps a whole copy
 * of public/ for every deployment, so this makes each one about 100 MB
 * smaller. (scripts/packed.py writes them, tests/packed.ts reads them.)
 */

async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** A zipped file's contents, or null if it isn't there. */
export async function fetchUnzipped(url: string): Promise<Uint8Array | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  const bytes = new Uint8Array(await res.arrayBuffer());
  // (Some servers unzip it on the way: then it's already plain.)
  return bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzip(bytes) : bytes;
}

/** A data file by its plain name ("/health/burden.json"), or null if it isn't there. */
export async function loadPacked<T>(name: string): Promise<T | null> {
  const bytes = await fetchUnzipped(`${name}.gz`);
  return bytes && (JSON.parse(new TextDecoder().decode(bytes)) as T);
}
