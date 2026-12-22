import { Circle, DashPathEffect, Group, Line } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { Ball } from '@/physics/ball';
import { BALL_RADIUS } from '@/physics/constants';
import type { ShotPrediction } from '@/physics/prediction';
import { add, scale, vec, type Vec2 } from '@/physics/vector';

import { RAIL_SIZE, type TableLayout } from './tableLayout';

type AimGuideProps = {
  layout: TableLayout;
  balls: Ball[];
  cueBall: Vec2;
  prediction: SharedValue<ShotPrediction | null>;
  showPaths: boolean;
};

const TARGET_LINE_LENGTH = 0.3;
const CUE_LINE_LENGTH = 0.18;
const GUIDE_COLOR = 'rgba(255, 255, 255, 0.85)';

export function AimGuide({ layout, balls, cueBall, prediction, showPaths }: AimGuideProps) {
  const { scale: pixels } = layout;
  const radius = BALL_RADIUS * pixels;
  const strokeWidth = Math.max(1.5, pixels * 0.004);
  const toScreen = (point: Vec2) => {
    'worklet';
    return vec((point.x + RAIL_SIZE) * pixels, (point.y + RAIL_SIZE) * pixels);
  };

  const ghostPoint = (value: ShotPrediction | null) => {
    'worklet';
    return value ? value.ghost : cueBall;
  };
  const ghost = useDerivedValue(() => toScreen(ghostPoint(prediction.get())));
  const ghostX = useDerivedValue(() => ghost.get().x);
  const ghostY = useDerivedValue(() => ghost.get().y);
  const target = useDerivedValue(() => {
    const value = prediction.get();
    const hit = value?.target;
    const ball = hit ? balls.find((candidate) => candidate.number === hit.ball) : undefined;
    if (!showPaths || !value || !hit || !ball) return null;
    return {
      from: toScreen(ball.position),
      to: toScreen(add(ball.position, scale(hit.direction, TARGET_LINE_LENGTH))),
      cueTo: toScreen(add(value.ghost, scale(hit.cueDirection, CUE_LINE_LENGTH))),
    };
  });
  const pathOpacity = useDerivedValue(() => (target.get() ? 1 : 0));
  const targetFrom = useDerivedValue(() => target.get()?.from ?? ghost.get());
  const targetTo = useDerivedValue(() => target.get()?.to ?? ghost.get());
  const cueTo = useDerivedValue(() => target.get()?.cueTo ?? ghost.get());

  return (
    <Group>
      <Line p1={toScreen(cueBall)} p2={ghost} color={GUIDE_COLOR} strokeWidth={strokeWidth}>
        <DashPathEffect intervals={[6, 5]} />
      </Line>
      <Circle
        cx={ghostX}
        cy={ghostY}
        r={radius}
        color={GUIDE_COLOR}
        style="stroke"
        strokeWidth={strokeWidth}
      />
      <Group opacity={pathOpacity}>
        <Line p1={targetFrom} p2={targetTo} color={GUIDE_COLOR} strokeWidth={strokeWidth} />
        <Line p1={ghost} p2={cueTo} color="rgba(255, 255, 255, 0.45)" strokeWidth={strokeWidth}>
          <DashPathEffect intervals={[4, 4]} />
        </Line>
      </Group>
    </Group>
  );
}
