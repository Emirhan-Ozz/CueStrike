export type Vec2 = { x: number; y: number };

export function vec(x: number, y: number): Vec2 {
  'worklet';
  return { x, y };
}

export function add(a: Vec2, b: Vec2) {
  'worklet';
  return vec(a.x + b.x, a.y + b.y);
}

export function subtract(a: Vec2, b: Vec2) {
  'worklet';
  return vec(a.x - b.x, a.y - b.y);
}

export function scale(v: Vec2, factor: number) {
  'worklet';
  return vec(v.x * factor, v.y * factor);
}

export function dot(a: Vec2, b: Vec2) {
  'worklet';
  return a.x * b.x + a.y * b.y;
}

export function length(v: Vec2) {
  'worklet';
  return Math.hypot(v.x, v.y);
}

export function distance(a: Vec2, b: Vec2) {
  'worklet';
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function rightOf(v: Vec2) {
  'worklet';
  return vec(-v.y, v.x);
}

export function normalize(v: Vec2) {
  'worklet';
  const size = length(v);
  return size === 0 ? vec(0, 0) : scale(v, 1 / size);
}

export function closestPointOnSegment(point: Vec2, start: Vec2, end: Vec2) {
  'worklet';
  const segment = subtract(end, start);
  const t = dot(subtract(point, start), segment) / dot(segment, segment);
  return add(start, scale(segment, Math.min(1, Math.max(0, t))));
}

export function rotate(v: Vec2, angle: number) {
  'worklet';
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(v.x * cos - v.y * sin, v.x * sin + v.y * cos);
}
