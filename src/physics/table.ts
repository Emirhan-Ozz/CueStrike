import { BALL_RADIUS, TABLE_LENGTH, TABLE_WIDTH } from './constants';
import { closestPointOnSegment, distance, vec, type Vec2 } from './vector';

export type Cushion = { start: Vec2; end: Vec2 };
export type Pocket = { id: number; position: Vec2; radius: number };

const CORNER_MOUTH = 0.08;
const CORNER_JAW_DEPTH = 0.05;
const SIDE_MOUTH_HALF = 0.062;
const SIDE_JAW_INSET = 0.012;
const SIDE_JAW_DEPTH = 0.05;

const mirrorX = ({ x, y }: Vec2) => vec(TABLE_LENGTH - x, y);
const mirrorY = ({ x, y }: Vec2) => vec(x, TABLE_WIDTH - y);
const mirrorCushion = (cushion: Cushion, mirror: (point: Vec2) => Vec2) => ({
  start: mirror(cushion.start),
  end: mirror(cushion.end),
});

const topLeftRail: Cushion[] = [
  { start: vec(CORNER_MOUTH - CORNER_JAW_DEPTH, -CORNER_JAW_DEPTH), end: vec(CORNER_MOUTH, 0) },
  { start: vec(CORNER_MOUTH, 0), end: vec(TABLE_LENGTH / 2 - SIDE_MOUTH_HALF, 0) },
  {
    start: vec(TABLE_LENGTH / 2 - SIDE_MOUTH_HALF, 0),
    end: vec(TABLE_LENGTH / 2 - SIDE_MOUTH_HALF + SIDE_JAW_INSET, -SIDE_JAW_DEPTH),
  },
];

const leftRail: Cushion[] = [
  { start: vec(-CORNER_JAW_DEPTH, CORNER_MOUTH - CORNER_JAW_DEPTH), end: vec(0, CORNER_MOUTH) },
  { start: vec(0, CORNER_MOUTH), end: vec(0, TABLE_WIDTH - CORNER_MOUTH) },
  {
    start: vec(0, TABLE_WIDTH - CORNER_MOUTH),
    end: vec(-CORNER_JAW_DEPTH, TABLE_WIDTH - CORNER_MOUTH + CORNER_JAW_DEPTH),
  },
];

const topRail = [...topLeftRail, ...topLeftRail.map((c) => mirrorCushion(c, mirrorX))];

export const CUSHIONS: Cushion[] = [
  ...topRail,
  ...topRail.map((c) => mirrorCushion(c, mirrorY)),
  ...leftRail,
  ...leftRail.map((c) => mirrorCushion(c, mirrorX)),
];

const CORNER_POCKET = { offset: -0.01, radius: 0.05 };
const SIDE_POCKET = { offset: -0.035, radius: 0.055 };

export const POCKETS: Pocket[] = [
  vec(CORNER_POCKET.offset, CORNER_POCKET.offset),
  vec(TABLE_LENGTH / 2, SIDE_POCKET.offset),
  vec(TABLE_LENGTH - CORNER_POCKET.offset, CORNER_POCKET.offset),
  vec(CORNER_POCKET.offset, TABLE_WIDTH - CORNER_POCKET.offset),
  vec(TABLE_LENGTH / 2, TABLE_WIDTH - SIDE_POCKET.offset),
  vec(TABLE_LENGTH - CORNER_POCKET.offset, TABLE_WIDTH - CORNER_POCKET.offset),
].map((position, id) => ({
  id,
  position,
  radius: id === 1 || id === 4 ? SIDE_POCKET.radius : CORNER_POCKET.radius,
}));

export const HEAD_STRING_X = TABLE_LENGTH / 4;
export const HEAD_SPOT = vec(HEAD_STRING_X, TABLE_WIDTH / 2);
export const FOOT_SPOT = vec((TABLE_LENGTH * 3) / 4, TABLE_WIDTH / 2);

export function tableClearance(point: Vec2) {
  'worklet';
  let clearance = Infinity;
  for (const { start, end } of CUSHIONS) {
    const gap = distance(point, closestPointOnSegment(point, start, end)) - BALL_RADIUS;
    if (gap < clearance) clearance = gap;
  }
  for (const pocket of POCKETS) {
    const gap = distance(point, pocket.position) - pocket.radius;
    if (gap < clearance) clearance = gap;
  }
  return clearance;
}

export function isBlockedByTable(point: Vec2) {
  'worklet';
  return tableClearance(point) < 0;
}

export const isOnPlayingSurface = (point: Vec2) =>
  point.x >= BALL_RADIUS &&
  point.y >= BALL_RADIUS &&
  point.x <= TABLE_LENGTH - BALL_RADIUS &&
  point.y <= TABLE_WIDTH - BALL_RADIUS &&
  !isBlockedByTable(point);
