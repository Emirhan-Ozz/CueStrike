import {
  BlurMask,
  Circle,
  Group,
  Shader,
  Skia,
  Text,
  type SkFont,
  type Transforms3d,
} from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { CUE_BALL } from '@/physics/ball';

import type { Orientation } from './ballOrientation';
import { STRIPE_BASE_COLOR, ballColor, isStripe } from './ballColors';
import { RAIL_SIZE } from './tableLayout';

export type BallFrame = { x: number; y: number; sink: number; orientation: Orientation };

type BallSpriteProps = {
  index: number;
  number: number;
  radius: number;
  scale: number;
  frames: SharedValue<BallFrame[]>;
  font: SkFont;
  glow: boolean;
};

const STRIPE_HALF_HEIGHT = 0.55;
const SPOT_RADIUS = 0.48;
const SINK_SHRINK = 0.6;

const ballEffect = Skia.RuntimeEffect.Make(`
uniform float3 axisX;
uniform float3 axisY;
uniform float3 axisZ;
uniform float radius;
uniform float4 color;
uniform float4 base;
uniform float stripe;
uniform float spots;

half4 main(float2 position) {
  float2 point = position / radius;
  float depth = sqrt(max(0.0, 1.0 - dot(point, point)));
  float3 normal = float3(point, -depth);
  float3 body = float3(dot(normal, axisX), dot(normal, axisY), dot(normal, axisZ));
  float2 slope = point / max(depth, 0.05);
  float edgeY = 0.6 * length(axisY.xy + axisY.z * slope) / radius;
  float edgeZ = 0.6 * length(axisZ.xy + axisZ.z * slope) / radius;
  float3 paint = color.rgb;
  if (stripe > 0.5) {
    float band = ${STRIPE_HALF_HEIGHT};
    paint = mix(color.rgb, base.rgb, smoothstep(band - edgeY, band + edgeY, abs(body.y)));
  }
  if (spots > 0.5) {
    float spot = ${Math.sqrt(1 - SPOT_RADIUS ** 2).toFixed(4)};
    paint = mix(paint, float3(0.984, 0.98, 0.961), smoothstep(spot - edgeZ, spot + edgeZ, abs(body.z)));
  }
  return half4(half3(paint * (0.78 - 0.22 * normal.z)), 1.0);
}
`)!;

function labelTransform(frame: BallFrame, side: 1 | -1, radius: number): Transforms3d {
  'worklet';
  const o = frame.orientation;
  const a = -side * o[0];
  const c = -side * o[1];
  const b = o[3];
  const d = o[4];
  const e = (a + d) / 2;
  const f = (a - d) / 2;
  const g = (c + b) / 2;
  const h = (c - b) / 2;
  const q = Math.hypot(e, h);
  const r = Math.hypot(f, g);
  const first = Math.atan2(g, f);
  const second = Math.atan2(h, e);
  return [
    { translateX: side * o[6] * radius },
    { translateY: side * o[7] * radius },
    { rotate: (second + first) / 2 },
    { scaleX: q + r },
    { scaleY: q - r },
    { rotate: (second - first) / 2 },
  ];
}

function labelOpacity(frame: BallFrame, side: 1 | -1) {
  'worklet';
  const facing = -side * frame.orientation[8];
  return Math.min(1, Math.max(0, (facing - 0.05) * 5));
}

type LabelProps = {
  index: number;
  side: 1 | -1;
  radius: number;
  frames: SharedValue<BallFrame[]>;
  font: SkFont;
  label: string;
  labelWidth: number;
};

function Label({ index, side, radius, frames, font, label, labelWidth }: LabelProps) {
  const transform = useDerivedValue(() => labelTransform(frames.value[index], side, radius));
  const opacity = useDerivedValue(() => labelOpacity(frames.value[index], side));

  return (
    <Group transform={transform} opacity={opacity}>
      <Text
        x={-labelWidth / 2}
        y={font.getSize() * 0.36}
        text={label}
        font={font}
        color="#151515"
      />
    </Group>
  );
}

function BallSpriteView({ index, number, radius, scale, frames, font, glow }: BallSpriteProps) {
  const transform = useDerivedValue(() => {
    const frame = frames.value[index];
    return [
      { translateX: (frame.x + RAIL_SIZE) * scale },
      { translateY: (frame.y + RAIL_SIZE) * scale },
      { scale: 1 - SINK_SHRINK * frame.sink },
    ];
  });
  const opacity = useDerivedValue(() => 1 - frames.value[index].sink);
  const ballShape = useMemo(() => Skia.Path.Circle(0, 0, radius), [radius]);

  const label = String(number);
  const labelWidth = font.measureText(label).width;
  const color = ballColor(number);
  const hasSpots = number !== CUE_BALL;
  const stripe = isStripe(number);
  const colors = useMemo(
    () => ({
      color: Array.from(Skia.Color(color)),
      base: Array.from(Skia.Color(stripe ? STRIPE_BASE_COLOR : color)),
    }),
    [color, stripe],
  );
  const uniforms = useDerivedValue(() => {
    const o = frames.value[index].orientation;
    return {
      axisX: [o[0], o[1], o[2]],
      axisY: [o[3], o[4], o[5]],
      axisZ: [o[6], o[7], o[8]],
      radius,
      color: colors.color,
      base: colors.base,
      stripe: stripe ? 1 : 0,
      spots: hasSpots ? 1 : 0,
    };
  });

  return (
    <Group transform={transform} opacity={opacity}>
      {glow && (
        <Circle cx={0} cy={0} r={radius} color={color} opacity={0.7}>
          <BlurMask blur={radius * 0.6} style="outer" />
        </Circle>
      )}
      <Circle cx={radius * 0.15} cy={radius * 0.2} r={radius} color="rgba(0, 0, 0, 0.35)" />
      <Circle cx={0} cy={0} r={radius}>
        <Shader source={ballEffect} uniforms={uniforms} />
      </Circle>
      {hasSpots && (
        <Group clip={ballShape}>
          {([-1, 1] as const).map((side) => (
            <Label
              key={side}
              index={index}
              side={side}
              radius={radius}
              frames={frames}
              font={font}
              label={label}
              labelWidth={labelWidth}
            />
          ))}
        </Group>
      )}
      <Circle
        cx={-radius * 0.35}
        cy={-radius * 0.4}
        r={radius * 0.28}
        color="rgba(255, 255, 255, 0.35)"
      />
    </Group>
  );
}

export const BallSprite = memo(BallSpriteView);
