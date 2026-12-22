import { BALL_RADIUS } from '@/physics/constants';

import { identityOrientation, turnBall } from './ballOrientation';

const rollingSpin = (vx: number, vy: number) => ({
  x: -vy / BALL_RADIUS,
  y: vx / BALL_RADIUS,
  z: 0,
});

const expectAxes = (actual: number[], expected: number[]) =>
  expected.forEach((value, index) => expect(actual[index]).toBeCloseTo(value, 6));

describe('turnBall', () => {
  it('rolls the top of the ball forward when the ball moves right', () => {
    const orientation = identityOrientation();
    const quarterTurnSeconds = (Math.PI / 2) * BALL_RADIUS;
    for (let i = 0; i < 100; i++)
      turnBall(orientation, rollingSpin(1, 0), quarterTurnSeconds / 100);
    expectAxes(orientation, [0, 0, 1, 0, 1, 0, -1, 0, 0]);
  });

  it('turns a full circle after rolling one circumference', () => {
    const orientation = identityOrientation();
    const fullTurnSeconds = 2 * Math.PI * BALL_RADIUS;
    for (let i = 0; i < 240; i++) turnBall(orientation, rollingSpin(0, 1), fullTurnSeconds / 240);
    expectAxes(orientation, identityOrientation());
  });

  it('keeps the axes unit length and at right angles', () => {
    const orientation = identityOrientation();
    for (let i = 0; i < 5000; i++) turnBall(orientation, { x: 31, y: -17, z: 9 }, 1 / 120);
    const [x, y, z] = [0, 3, 6].map((start) => orientation.slice(start, start + 3));
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    expect(dot(x, x)).toBeCloseTo(1, 9);
    expect(dot(y, y)).toBeCloseTo(1, 9);
    expect(dot(z, z)).toBeCloseTo(1, 9);
    expect(dot(x, y)).toBeCloseTo(0, 9);
    expect(dot(y, z)).toBeCloseTo(0, 9);
  });

  it('does nothing for a ball at rest', () => {
    const orientation = identityOrientation();
    turnBall(orientation, { x: 0, y: 0, z: 0 }, 1 / 120);
    expect(orientation).toEqual(identityOrientation());
  });
});
