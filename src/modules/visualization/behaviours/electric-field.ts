/**
 * Electric field of point charges in a plane (behaviour `vector_field`).
 *
 * E(p) = Σ qᵢ (p − pᵢ) / |p − pᵢ|³   (relative units, k = 1)
 *
 * Field lines are traced with fourth-order Runge–Kutta along the unit field
 * direction. Lines start on positive charges in proportion to |q| and end on
 * negative charges or at the edge of the view. If there are no positive
 * charges, lines are traced backwards from the negative charges instead.
 */

export type PointCharge = { id: string; q: number; position: [number, number]; radius: number };
export type Bounds = [number, number, number, number];
export type FieldLine = { from: string; to: string | null; points: [number, number][] };

export function fieldAt(p: [number, number], charges: readonly PointCharge[]): [number, number] {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = p[0] - c.position[0];
    const dy = p[1] - c.position[1];
    const r2 = dx * dx + dy * dy;
    if (r2 < 1e-12) continue;
    const inv = c.q / (r2 * Math.sqrt(r2));
    ex += dx * inv;
    ey += dy * inv;
  }
  return [ex, ey];
}

function unitField(p: [number, number], charges: readonly PointCharge[], sign: number): [number, number] {
  const [ex, ey] = fieldAt(p, charges);
  const m = Math.hypot(ex, ey);
  return m < 1e-12 ? [0, 0] : [(sign * ex) / m, (sign * ey) / m];
}

function inside(p: [number, number], b: Bounds, margin: number) {
  return p[0] > b[0] - margin && p[0] < b[2] + margin && p[1] > b[1] - margin && p[1] < b[3] + margin;
}

export function traceFieldLines(
  charges: readonly PointCharge[],
  opts: { bounds: Bounds; linesPerUnitCharge: number; step?: number; maxSteps?: number },
): FieldLine[] {
  const active = charges.filter((c) => c.q !== 0);
  const positives = active.filter((c) => c.q > 0);
  // Trace forwards from + charges; with none, backwards from − charges.
  const sources = positives.length ? positives : active.filter((c) => c.q < 0);
  const sign = positives.length ? 1 : -1;
  const sinks = active.filter((c) => Math.sign(c.q) === -sign);

  const span = Math.max(opts.bounds[2] - opts.bounds[0], opts.bounds[3] - opts.bounds[1]);
  const h = opts.step ?? span / 400;
  const maxSteps = opts.maxSteps ?? 3000;
  const margin = span * 0.15;
  const lines: FieldLine[] = [];

  for (const src of sources) {
    const n = Math.max(1, Math.round(Math.abs(src.q) * opts.linesPerUnitCharge));
    for (let k = 0; k < n; k++) {
      // Offset by half a step so no line starts exactly on the axis.
      const a = ((k + 0.5) / n) * Math.PI * 2;
      let p: [number, number] = [
        src.position[0] + Math.cos(a) * src.radius,
        src.position[1] + Math.sin(a) * src.radius,
      ];
      const points: [number, number][] = [p];
      let to: string | null = null;

      for (let i = 0; i < maxSteps; i++) {
        const k1 = unitField(p, active, sign);
        const k2 = unitField([p[0] + (h / 2) * k1[0], p[1] + (h / 2) * k1[1]], active, sign);
        const k3 = unitField([p[0] + (h / 2) * k2[0], p[1] + (h / 2) * k2[1]], active, sign);
        const k4 = unitField([p[0] + h * k3[0], p[1] + h * k3[1]], active, sign);
        const dx = (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
        const dy = (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
        if (Math.hypot(dx, dy) < h * 1e-3) break; // stagnation point
        p = [p[0] + dx, p[1] + dy];
        points.push(p);

        const hit = sinks.find((c) => Math.hypot(p[0] - c.position[0], p[1] - c.position[1]) <= c.radius);
        if (hit) {
          to = hit.id;
          break;
        }
        if (!inside(p, opts.bounds, margin)) break;
      }
      // Backward-traced lines are reversed so points always follow E.
      lines.push(sign === 1 ? { from: src.id, to, points } : { from: to ?? "", to: src.id, points: points.reverse() });
    }
  }
  return lines;
}

/** Point and unit tangent at a fraction (0–1) of a polyline's length. */
export function pointAlong(points: readonly [number, number][], t: number): { p: [number, number]; dir: [number, number] } {
  let total = 0;
  const seg: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let target = Math.min(Math.max(t, 0), 1) * total;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i] || i === seg.length - 1) {
      const a = points[i];
      const b = points[i + 1];
      const f = seg[i] ? Math.min(target / seg[i], 1) : 0;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const m = Math.hypot(dx, dy) || 1;
      return { p: [a[0] + dx * f, a[1] + dy * f], dir: [dx / m, dy / m] };
    }
    target -= seg[i];
  }
  return { p: points[0], dir: [1, 0] };
}
