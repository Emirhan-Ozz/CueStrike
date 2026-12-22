import { memo, useRef } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { useTranslation } from '@/i18n/useTranslation';
import { useTheme } from '@/theme/useTheme';

type FineAimProps = { disabled: boolean; onTurn: (angle: number) => void };

const WIDTH = 76;
const DEGREE = Math.PI / 180;
const SLIDE_ANGLE_PER_POINT = 0.1 * DEGREE;
const TAP_ANGLE = 0.25 * DEGREE;
const TAP_SLOP = 4;

function FineAimView({ disabled, onTurn }: FineAimProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const touch = useRef({ startX: 0, lastX: 0, sliding: false });

  const start = ({ nativeEvent }: GestureResponderEvent) => {
    touch.current = { startX: nativeEvent.pageX, lastX: nativeEvent.pageX, sliding: false };
  };

  const move = ({ nativeEvent }: GestureResponderEvent) => {
    const current = touch.current;
    if (Math.abs(nativeEvent.pageX - current.startX) > TAP_SLOP) current.sliding = true;
    if (!current.sliding) return;
    onTurn((nativeEvent.pageX - current.lastX) * SLIDE_ANGLE_PER_POINT);
    current.lastX = nativeEvent.pageX;
  };

  const release = ({ nativeEvent }: GestureResponderEvent) => {
    if (!touch.current.sliding) onTurn(nativeEvent.locationX < WIDTH / 2 ? -TAP_ANGLE : TAP_ANGLE);
  };

  return (
    <View style={styles.container}>
      <AppText variant="caption" style={styles.caption}>
        {t('game.fineAim')}
      </AppText>
      <View
        accessibilityRole="adjustable"
        accessibilityLabel={t('game.fineAim')}
        accessibilityHint={t('game.fineAimHint')}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          onTurn(nativeEvent.actionName === 'increment' ? TAP_ANGLE : -TAP_ANGLE)
        }
        onStartShouldSetResponder={() => !disabled}
        onResponderTerminationRequest={() => false}
        onResponderGrant={start}
        onResponderMove={move}
        onResponderRelease={release}
        style={[
          styles.pad,
          { backgroundColor: theme.surface, borderColor: theme.border },
          disabled && styles.disabled,
        ]}
      >
        <View pointerEvents="none">
          <Icon name="chevron-left" size={20} color={theme.text} />
        </View>
        <View pointerEvents="none" style={styles.ticks}>
          {[0, 1, 2, 3, 4].map((tick) => (
            <View
              key={tick}
              style={[
                styles.tick,
                { backgroundColor: tick === 2 ? theme.accent : theme.border },
                tick === 2 && styles.middleTick,
              ]}
            />
          ))}
        </View>
        <View pointerEvents="none">
          <Icon name="chevron-right" size={20} color={theme.text} />
        </View>
      </View>
    </View>
  );
}

export const FineAim = memo(FineAimView);

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 2 },
  caption: { fontSize: 11, lineHeight: 14 },
  pad: {
    width: WIDTH,
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  ticks: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tick: { width: 2, height: 10, borderRadius: 1 },
  middleTick: { height: 18 },
  disabled: { opacity: 0.4 },
});
