import { CUE_BALL, type Ball } from './ball';
import { BALL_RADIUS } from './constants';
import { isBlockedByTable, tableClearance } from './table';
import { add, dot, normalize, scale, subtract, type Vec2 } from './vector';

export type ShotPrediction = {
  ghost: Vec2;
  target: { ball: number; direction: Vec2; cueDirection: Vec2 } | null;
};

const MAX_DISTANCE = 3.2;
const MARCH_STEP = BALL_RADIUS / 4;
const REFINE_STEPS = 12;

function distanceToBall(start: Vec2, direction: Vec2, center: Vec2) {
  'worklet';
  const offset = subtract(start, center);
  const along = dot(offset, direction);
  const discriminant = along * along - (dot(offset, offset) - (2 * BALL_RADIUS) ** 2);
  if (discriminant < 0) return null;

  const travel = -along - Math.sqrt(discriminant);
  return travel >= 0 ? travel : null;
}

function distanceToTableEdge(start: Vec2, direction: Vec2, limit: number) {
  'worklet';
  const pointAt = (travel: number) => add(start, scale(direction, travel));
  let free = 0;
  let blocked = MARCH_STEP;

  for (;;) {
    blocked = free + Math.max(tableClearance(pointAt(free)), MARCH_STEP);
    if (blocked >= limit) return limit;
    if (isBlockedByTable(pointAt(blocked))) break;
    free = blocked;
  }

  for (let i = 0; i < REFINE_STEPS; i++) {
    const middle = (free + blocked) / 2;
    if (isBlockedByTable(pointAt(middle))) blocked = middle;
    else free = middle;
  }
  return free;
}

export function predictShot(balls: Ball[], aim: Vec2): ShotPrediction | null {
  'worklet';
  const cueBall = balls.find((ball) => ball.number === CUE_BALL && !ball.pocketed);
  if (!cueBall) return null;

  const direction = normalize(aim);
  let nearest: { ball: Ball; travel: number } | null = null;

  for (const ball of balls) {
    if (ball === cueBall || ball.pocketed) continue;
    const travel = distanceToBall(cueBall.position, direction, ball.position);
    if (travel !== null && (!nearest || travel < nearest.travel)) nearest = { ball, travel };
  }

  const edgeTravel = distanceToTableEdge(
    cueBall.position,
    direction,
    nearest?.travel ?? MAX_DISTANCE,
  );

  if (!nearest || edgeTravel < nearest.travel) {
    return { ghost: add(cueBall.position, scale(direction, edgeTravel)), target: null };
  }

  const ghost = add(cueBall.position, scale(direction, nearest.travel));
  const targetDirection = normalize(subtract(nearest.ball.position, ghost));
  const cueDirection = normalize(
    subtract(direction, scale(targetDirection, dot(direction, targetDirection))),
  );

  return {
    ghost,
    target: { ball: nearest.ball.number, direction: targetDirection, cueDirection },
  };
}
