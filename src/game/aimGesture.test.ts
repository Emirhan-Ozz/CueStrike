import { CUE_BALL, createBall } from '@/physics/ball';
import { rotate, vec } from '@/physics/vector';

import { pullLength, tapTarget, turnAround } from './aimGesture';

const cueBall = vec(1, 0.6);

test('the aim turns by exactly the angle the finger makes around the cue ball', () => {
  for (const radius of [0.05, 0.3, 1.2]) {
    const to = vec(cueBall.x + radius * Math.cos(1.2), cueBall.y + radius * Math.sin(1.2));
    expect(turnAround(cueBall, vec(cueBall.x + radius, cueBall.y), to)).toBeCloseTo(1.2, 10);
  }
});

test('turning the other way gives a negative angle and a move toward the ball none', () => {
  expect(turnAround(cueBall, vec(1.5, 0.6), vec(1.5, 0.59))).toBeLessThan(0);
  expect(turnAround(cueBall, vec(1.5, 0.6), vec(1.3, 0.6))).toBeCloseTo(0, 10);
});

test('a finger that comes back to its start brings the aim back too', () => {
  const path = [vec(1.9, 0.1), vec(0.1, 0.1), vec(0.1, 0.5), vec(1.9, 0.5), vec(1.9, 0.1)];
  const aim = vec(1, 0);
  const aims = path.map((finger) => rotate(aim, turnAround(cueBall, path[0]!, finger)));
  expect(aims.at(-1)!.x).toBeCloseTo(1, 10);
  expect(aims.at(-1)!.y).toBeCloseTo(0, 10);
  expect(aims[2]!.x).toBeLessThan(0);
});

test('full power can be reached from every starting point on the power bar', () => {
  const [top, bottom, screen] = [34, 290, 392];
  expect(pullLength(top, bottom, screen)).toBe(bottom - top);
  for (let start = top; start <= bottom; start += 1) {
    expect(start + pullLength(start, bottom, screen)).toBeLessThan(screen);
    expect(pullLength(start, bottom, screen)).toBeGreaterThanOrEqual(90);
  }
});

test('a tap aims at the ball under the finger, or at the tapped spot', () => {
  const balls = [
    createBall(CUE_BALL, cueBall),
    createBall(3, vec(2, 0.6)),
    createBall(5, vec(2, 0.9)),
  ];
  expect(tapTarget(balls, vec(2.02, 0.61), 0.05)).toEqual(vec(2, 0.6));
  expect(tapTarget(balls, vec(1.5, 1), 0.05)).toEqual(vec(1.5, 1));
  expect(tapTarget(balls, vec(1.02, 0.6), 0.05)).toBeNull();
});

test('pocketed balls are not tap targets', () => {
  const pocketed = { ...createBall(3, vec(2, 0.6)), pocketed: true };
  const balls = [createBall(CUE_BALL, cueBall), pocketed];
  expect(tapTarget(balls, vec(2.01, 0.6), 0.05)).toEqual(vec(2.01, 0.6));
});
