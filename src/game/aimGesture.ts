import { CUE_BALL, type Ball } from '@/physics/ball';
import { distance, subtract, type Vec2 } from '@/physics/vector';

const MIN_PULL_PX = 120;
const SCREEN_EDGE_PX = 12;

export function turnAround(center: Vec2, from: Vec2, to: Vec2) {
  const start = subtract(from, center);
  const end = subtract(to, center);
  return Math.atan2(start.x * end.y - start.y * end.x, start.x * end.x + start.y * end.y);
}

export function pullLength(startY: number, trackBottom: number, screenBottom: number) {
  const roomInTrack = Math.max(trackBottom - startY, MIN_PULL_PX);
  return Math.max(1, Math.min(roomInTrack, screenBottom - SCREEN_EDGE_PX - startY));
}

export function tapTarget(balls: Ball[], point: Vec2, reach: number): Vec2 | null {
  const cueBall = balls.find((ball) => ball.number === CUE_BALL && !ball.pocketed);
  if (!cueBall || distance(point, cueBall.position) < reach) return null;
  let closest: Ball | null = null;
  for (const ball of balls) {
    if (ball.pocketed || ball.number === CUE_BALL) continue;
    const gap = distance(point, ball.position);
    if (gap < reach && (!closest || gap < distance(point, closest.position))) closest = ball;
  }
  return closest ? closest.position : point;
}
