import { Canvas, Circle, matchFont } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { CUE_BALL, type Ball } from '@/physics/ball';
import { BALL_RADIUS } from '@/physics/constants';
import { predictShot } from '@/physics/prediction';
import type { Vec2 } from '@/physics/vector';
import type { PlacementArea } from '@/rules/eightBall';
import type { TableColors } from '@/theme/themes';

import { AimGuide } from './AimGuide';
import { BallSprite, type BallFrame } from './BallSprite';
import { CueStick } from './CueStick';
import { TableSurface } from './TableSurface';
import type { TableLayout } from './tableLayout';

type PoolTableProps = {
  layout: TableLayout;
  colors: TableColors;
  balls: Ball[];
  frames: SharedValue<BallFrame[]>;
  aim: SharedValue<Vec2>;
  showAim: boolean;
  pull: SharedValue<number>;
  showPaths: boolean;
  placement: PlacementArea | null;
};

type TableSceneProps = {
  layout: TableLayout;
  colors: TableColors;
  numbers: number[];
  frames: SharedValue<BallFrame[]>;
  highlightKitchen: boolean;
};

const TableScene = memo(function TableScene({
  layout,
  colors,
  numbers,
  frames,
  highlightKitchen,
}: TableSceneProps) {
  const radius = BALL_RADIUS * layout.scale;
  const font = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ android: 'sans-serif', default: 'Helvetica' }),
        fontSize: Math.max(7, radius * 0.95),
        fontWeight: 'bold',
      }),
    [radius],
  );

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <TableSurface layout={layout} colors={colors} highlightKitchen={highlightKitchen} />
      {numbers.map((number, index) => (
        <BallSprite
          key={number}
          index={index}
          number={number}
          radius={radius}
          scale={layout.scale}
          frames={frames}
          font={font}
          glow={colors.ballGlow}
        />
      ))}
    </Canvas>
  );
});

type AimLayerProps = {
  layout: TableLayout;
  balls: Ball[];
  cueBall: Vec2;
  aim: SharedValue<Vec2>;
  pull: SharedValue<number>;
  showPaths: boolean;
};

function AimLayer({ layout, balls, cueBall, aim, pull, showPaths }: AimLayerProps) {
  const prediction = useDerivedValue(() => predictShot(balls, aim.get()));

  return (
    <>
      <AimGuide
        layout={layout}
        balls={balls}
        cueBall={cueBall}
        prediction={prediction}
        showPaths={showPaths}
      />
      <CueStick layout={layout} cueBall={cueBall} aim={aim} pull={pull} />
    </>
  );
}

export function PoolTable({
  layout,
  colors,
  balls,
  frames,
  aim,
  showAim,
  pull,
  showPaths,
  placement,
}: PoolTableProps) {
  const radius = BALL_RADIUS * layout.scale;
  const numbers = useMemo(() => balls.map((ball) => ball.number), [balls]);
  const cueBall = balls.find((ball) => ball.number === CUE_BALL && !ball.pocketed);

  return (
    <View style={{ width: layout.width, height: layout.height }}>
      <TableScene
        layout={layout}
        colors={colors}
        numbers={numbers}
        frames={frames}
        highlightKitchen={placement === 'kitchen'}
      />
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {placement && cueBall && (
          <Circle
            cx={layout.toScreen(cueBall.position).x}
            cy={layout.toScreen(cueBall.position).y}
            r={radius * 1.7}
            style="stroke"
            strokeWidth={2}
            color="rgba(255, 255, 255, 0.8)"
          />
        )}
        {showAim && cueBall && (
          <AimLayer
            layout={layout}
            balls={balls}
            cueBall={cueBall.position}
            aim={aim}
            pull={pull}
            showPaths={showPaths}
          />
        )}
      </Canvas>
    </View>
  );
}
