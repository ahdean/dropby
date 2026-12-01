"use client";

import { JOURNEYS, type JourneyId } from "@/lib/adventure/trail";
import { LAND_K, LAND_PATH, WORLD_H, WORLD_W } from "@/lib/adventure/world-land";

const px = (lon: number) => (lon + 180) * LAND_K;
const py = (lat: number) => (90 - lat) * LAND_K;

/** A box round some points, padded, and widened to twice as wide as tall. */
function frame(points: [number, number][], pad: number): [number, number, number, number] {
  let x0 = Math.min(...points.map((p) => p[0])) - pad * 1.6;
  let x1 = Math.max(...points.map((p) => p[0])) + pad * 1.6;
  let y0 = Math.min(...points.map((p) => p[1])) - pad;
  let y1 = Math.max(...points.map((p) => p[1])) + pad;
  const w = x1 - x0;
  const h = y1 - y0;
  if (w < h * 2) {
    const grow = (h * 2 - w) / 2;
    x0 -= grow;
    x1 += grow;
  } else {
    const grow = (w / 2 - h) / 2;
    y0 -= grow;
    y1 += grow;
  }
  return [x0, y0, x1 - x0, y1 - y0];
}

/** Where along a journey's route a distance comes (between two landmarks). */
export function positionOn(journey: JourneyId, distance: number): [number, number] {
  const marks = JOURNEYS[journey].landmarks;
  for (let i = 0; i < marks.length - 1; i++) {
    const a = marks[i];
    const b = marks[i + 1];
    if (distance <= b.at) {
      const k = Math.max(0, Math.min(1, (distance - a.at) / (b.at - a.at || 1)));
      return [px(a.lon + (b.lon - a.lon) * k), py(a.lat + (b.lat - a.lat) * k)];
    }
  }
  const last = marks[marks.length - 1];
  return [px(last.lon), py(last.lat)];
}

const ROUTE_COLOURS: Record<JourneyId, string> = { oregon: "#c9453b", silk: "#b8862a", voyage: "#2a6ac8" };

/**
 * A journey on the world map: the land and sea, the route with its
 * landmarks (the way already travelled drawn solid), and where you are now.
 */
export function TrailMap({ journey, distance, reached, traveller }: { journey: JourneyId; distance: number; reached: number; traveller: string }) {
  const j = JOURNEYS[journey];
  const pts = j.landmarks.map((m): [number, number] => [px(m.lon), py(m.lat)]);
  const [x, y, w, h] = frame(pts, 6 * LAND_K);
  const here = positionOn(journey, distance);
  const done = [...pts.slice(0, reached + 1), here];
  const font = w / 40;
  const colour = ROUTE_COLOURS[journey];
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className="block w-full border-4 border-black" style={{ aspectRatio: "2 / 1", background: "#9fc8e8" }} role="img" aria-label={`Map of ${j.route}: ${Math.round(distance)} of ${j.total} ${j.unit} travelled`}>
      {/* Lines of latitude and longitude, every 10°. */}
      {Array.from({ length: 37 }, (_, i) => (
        <line key={`v${i}`} x1={i * 10 * LAND_K} y1={0} x2={i * 10 * LAND_K} y2={WORLD_H} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
      ))}
      {Array.from({ length: 19 }, (_, i) => (
        <line key={`h${i}`} x1={0} y1={i * 10 * LAND_K} x2={WORLD_W} y2={i * 10 * LAND_K} stroke="#ffffff" strokeOpacity={i === 9 ? 0.7 : 0.35} strokeWidth={i === 9 ? 0.8 : 0.3} vectorEffect="non-scaling-stroke" />
      ))}
      <path d={LAND_PATH} fill="#eadfb4" stroke="#8a7a5a" strokeWidth={0.8} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      {/* The whole way, then the way so far. */}
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={colour} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
      <polyline points={done.map((p) => p.join(",")).join(" ")} fill="none" stroke={colour} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {j.landmarks.map((m, i) => {
        const [mx, my] = pts[i];
        // Names for the start, the end, the last place reached and the next (the rest on hover).
        const labelled = i === 0 || i === j.landmarks.length - 1 || i === reached || i === reached + 1;
        return (
          <g key={m.name}>
            <circle cx={mx} cy={my} r={font * 0.32} fill={i <= reached ? colour : "#ffffff"} stroke="#2b2321" strokeWidth={0.8} vectorEffect="non-scaling-stroke">
              <title>{m.name}</title>
            </circle>
            {labelled && (
              <text
                // The next stop's name goes under its dot (so it doesn't meet the last one's); names near the right edge go to the left.
                x={mx > x + w * 0.72 ? mx - font * 0.5 : mx + font * 0.5}
                y={i === reached + 1 ? my + font * 1.2 : my - font * 0.4}
                textAnchor={mx > x + w * 0.72 ? "end" : "start"}
                fontSize={font}
                fill="#2b2321"
                stroke="#ffffff"
                strokeWidth={font * 0.22}
                paintOrder="stroke"
                fontFamily="inherit"
              >
                {m.name}
              </text>
            )}
          </g>
        );
      })}
      <text x={here[0]} y={here[1]} fontSize={font * 2} textAnchor="middle" dominantBaseline="central">
        {traveller}
      </text>
    </svg>
  );
}

/** The whole world, with all three journeys on it (for choosing one). */
export function WorldOfJourneys() {
  const ids = Object.keys(JOURNEYS) as JourneyId[];
  // Most of the world, from the far north to the southern oceans.
  const [x, y, w, h] = [0, 12 * LAND_K, WORLD_W, 130 * LAND_K];
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className="block w-full border-4 border-black" style={{ background: "#9fc8e8" }} role="img" aria-label="The three journeys on a world map">
      <path d={LAND_PATH} fill="#eadfb4" stroke="#8a7a5a" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
      {ids.map((id) => {
        const pts = JOURNEYS[id].landmarks.map((m) => `${px(m.lon)},${py(m.lat)}`);
        const [sx, sy] = pts[0].split(",").map(Number);
        return (
          <g key={id}>
            <polyline points={pts.join(" ")} fill="none" stroke={ROUTE_COLOURS[id]} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <text x={sx} y={sy - 6} fontSize={18} textAnchor="middle">
              {JOURNEYS[id].emoji}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
