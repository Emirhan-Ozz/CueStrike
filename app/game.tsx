import { router, useIsFocused, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { MatchHighlights } from '@/achievements/achievementRules';
import { MAX_LEVEL, MIN_LEVEL, planCpuShot } from '@/ai/cpuPlayer';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useRepositories } from '@/db/DatabaseProvider';
import type { MatchAchievement } from '@/db/repositories/achievementRepository';
import type { FinishedMatch } from '@/db/repositories/matchRepository';
import { tapTarget, turnAround } from '@/game/aimGesture';
import { findTouch } from '@/game/touch';
import { FineAim } from '@/game/FineAim';
import { PowerBar } from '@/game/PowerBar';
import { SpinPicker } from '@/game/SpinPicker';
import { useTranslation } from '@/i18n/useTranslation';
import { cpuOpponent, toCpuMatch } from '@/match/cpuMatch';
import type { MatchPlayers } from '@/match/finishedMatch';
import { MatchOverDialog } from '@/match/MatchOverDialog';
import { PauseMenu } from '@/match/PauseMenu';
import { matchStatus } from '@/match/matchMessages';
import { PlayerPanel } from '@/match/PlayerPanel';
import { saveMatchResult } from '@/match/saveMatchResult';
import { useMatch } from '@/match/useMatch';
import { CUE_BALL } from '@/physics/ball';
import { BALL_RADIUS } from '@/physics/constants';
import type { Strike, TipOffset } from '@/physics/strike';
import {
  add,
  distance,
  length,
  normalize,
  rotate,
  scale,
  subtract,
  vec,
  type Vec2,
} from '@/physics/vector';
import { MAX_PULL_BACK, TIP_GAP } from '@/render/CueStick';
import { PoolTable } from '@/render/PoolTable';
import { createTableLayout } from '@/render/tableLayout';
import { isOnEight } from '@/rules/eightBall';
import { canPlaceBall, clampToArea } from '@/rules/placement';
import { useSettings } from '@/settings/SettingsProvider';
import { useTheme } from '@/theme/useTheme';

const NO_SPIN: TipOffset = { side: 0, vertical: 0 };
const GRAB_DISTANCE_PX = 36;
const TAP_SLOP_PX = 8;
const TAP_REACH_PX = 24;
const DEAD_ZONE_PX = 24;
const TAP_MS = 250;
const STRIKE_MS = 120;
const STRIKE_CONTACT = -TIP_GAP / MAX_PULL_BACK;
const CPU_THINK_MS = 700;
const CPU_AIM_MS = 900;
const CPU_INDEX = 1;

function PauseButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('pause.open')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pauseButton,
        {
          backgroundColor: pressed ? theme.surfaceRaised : theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      <Icon name="pause" size={20} color={theme.text} />
    </Pressable>
  );
}

type TableTouch = {
  finger: number;
  mode: 'aim' | 'place';
  origin: Vec2;
  start: Vec2;
  startedAt: number;
  moved: boolean;
  grip: { finger: Vec2; aim: Vec2 } | null;
};

function Match({ players, cpuLevel }: { players: MatchPlayers; cpuLevel: number | null }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const repositories = useRepositories();
  const { aimAssist } = useSettings().settings;
  const [area, setArea] = useState({ width: 0, height: 0 });
  // A shared value, not state: aiming redraws only the aim layer, on the UI thread.
  const aim = useSharedValue<Vec2>(vec(1, 0));
  const [power, setPower] = useState(0);
  const pull = useSharedValue(0);
  const [striking, setStriking] = useState(false);
  const strikeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [tipOffset, setTipOffset] = useState(NO_SPIN);
  const [saveFailed, setSaveFailed] = useState(false);
  const [unlocked, setUnlocked] = useState<MatchAchievement[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const isFocused = useIsFocused();
  const touch = useRef<TableTouch | null>(null);
  const matchNumber = useRef(0);

  const saveMatch = useCallback(
    (match: FinishedMatch, highlights: MatchHighlights, ballsLeft: number[]) => {
      const savingMatch = matchNumber.current;
      const isCurrent = () => savingMatch === matchNumber.current;
      setSaveFailed(false);
      setUnlocked([]);
      const saved =
        cpuLevel === null
          ? saveMatchResult(repositories, match, highlights).then(({ matchId }) =>
              repositories.achievements.listForMatch(matchId),
            )
          : repositories.cpuMatches
              .save(toCpuMatch(match, cpuLevel, ballsLeft))
              .then((): MatchAchievement[] => []);
      saved
        .then((achievements) => {
          if (isCurrent()) setUnlocked(achievements);
        })
        .catch(() => {
          if (isCurrent()) setSaveFailed(true);
        });
    },
    [repositories, cpuLevel],
  );
  const {
    balls,
    frames,
    isMoving,
    placeBall,
    state,
    outcome,
    shoot,
    rematch,
    restart,
    setPaused: setTablePaused,
  } = useMatch(players, saveMatch);

  const names: [string, string] = [players[0].name, players[1].name];

  const startRematch = () => {
    matchNumber.current += 1;
    setUnlocked([]);
    setSaveFailed(false);
    rematch();
  };

  const openPause = () => {
    setTablePaused(true);
    setPaused(true);
  };

  const resume = () => {
    setTablePaused(false);
    setPaused(false);
  };

  const restartMatch = () => {
    matchNumber.current += 1;
    resume();
    restart();
  };
  const isOver = state.winner !== null;
  const layout = useMemo(() => createTableLayout(area.width, area.height), [area]);
  const ballsOnTable = useMemo(
    () => balls.filter((ball) => !ball.pocketed).map((ball) => ball.number),
    [balls],
  );
  const cueBall = balls.find((ball) => ball.number === CUE_BALL && !ball.pocketed);
  const isCpuTurn = cpuLevel !== null && state.turn === CPU_INDEX && !isOver;
  const showAim = !isMoving && !isOver && cueBall !== undefined;
  const canAim = showAim && !isCpuTurn && !striking;

  const changePower = useCallback(
    (value: number) => {
      setPower(value);
      pull.set(value);
    },
    [pull],
  );

  const strike = (shot: Strike) => {
    setStriking(true);
    pull.set(withTiming(STRIKE_CONTACT, { duration: STRIKE_MS, easing: Easing.in(Easing.quad) }));
    strikeTimer.current = setTimeout(() => {
      shoot(shot);
      setStriking(false);
      changePower(0);
    }, STRIKE_MS);
  };

  useEffect(() => () => clearTimeout(strikeTimer.current), []);

  const aimCpuShot = useEffectEvent((level: number) => {
    const plan = planCpuShot(balls, state, level);
    if (plan.placement) placeBall(CUE_BALL, plan.placement);
    aim.set(normalize(plan.strike.direction));
    changePower(plan.strike.power);
    return plan.strike;
  });

  const fireCpuShot = useEffectEvent((shot: Strike) => strike(shot));

  useEffect(() => {
    if (!isCpuTurn || isMoving || paused || !isFocused || cpuLevel === null) return;
    let shotTimer: ReturnType<typeof setTimeout> | undefined;
    const thinkTimer = setTimeout(() => {
      const strike = aimCpuShot(cpuLevel);
      shotTimer = setTimeout(() => fireCpuShot(strike), CPU_AIM_MS);
    }, CPU_THINK_MS);
    return () => {
      clearTimeout(thinkTimer);
      clearTimeout(shotTimer);
    };
  }, [isCpuTurn, isMoving, paused, isFocused, cpuLevel, state]);

  usePreventRemove(!isOver && !leaving, openPause);

  // "Main menu" always goes back to the home screen, past the setup screen that opened the match.
  useEffect(() => {
    if (leaving) router.dismissTo('/');
  }, [leaving]);

  const turnAim = useCallback((angle: number) => aim.set(rotate(aim.get(), angle)), [aim]);

  const aimAt = (point: Vec2) => {
    if (!cueBall) return;
    const direction = subtract(point, cueBall.position);
    if (length(direction) > 0.01) aim.set(normalize(direction));
  };

  const moveCueBall = (point: Vec2) => {
    if (!state.ballInHand) return;
    const spot = clampToArea(point, state.ballInHand);
    if (canPlaceBall(balls, CUE_BALL, spot, state.ballInHand)) placeBall(CUE_BALL, spot);
  };

  const startTouch = ({ nativeEvent }: GestureResponderEvent) => {
    const start = vec(nativeEvent.locationX, nativeEvent.locationY);
    const point = layout.toTable(start);
    const grabDistance = Math.max(BALL_RADIUS * 2, GRAB_DISTANCE_PX / layout.scale);
    const grabsCueBall =
      state.ballInHand !== null && cueBall && distance(point, cueBall.position) < grabDistance;
    touch.current = {
      finger: nativeEvent.identifier,
      mode: grabsCueBall ? 'place' : 'aim',
      origin: subtract(vec(nativeEvent.pageX, nativeEvent.pageY), start),
      start,
      startedAt: nativeEvent.timestamp,
      moved: false,
      grip: null,
    };
  };

  const moveTouch = (event: GestureResponderEvent) => {
    const current = touch.current;
    const finger = current && findTouch(event, current.finger);
    if (!current || !finger) return;
    const spot = subtract(vec(finger.pageX, finger.pageY), current.origin);
    const point = layout.toTable(spot);
    if (current.mode === 'place') {
      moveCueBall(point);
      return;
    }
    const travel = subtract(spot, current.start);
    if (!current.moved && length(travel) < TAP_SLOP_PX) return;
    if (!cueBall) return;
    const isClear = (place: Vec2) =>
      distance(place, cueBall.position) >= DEAD_ZONE_PX / layout.scale;
    if (!current.moved) {
      current.moved = true;
      const slop = scale(normalize(travel), TAP_SLOP_PX);
      const gripPoint = layout.toTable(add(current.start, slop));
      if (isClear(gripPoint)) current.grip = { finger: gripPoint, aim: aim.get() };
    }
    if (!isClear(point)) return;
    current.grip ??= { finger: point, aim: aim.get() };
    const { finger: gripped, aim: startAim } = current.grip;
    aim.set(rotate(startAim, turnAround(cueBall.position, gripped, point)));
  };

  const endTouch = ({ nativeEvent }: GestureResponderEvent) => {
    const current = touch.current;
    touch.current = null;
    if (!current || current.mode !== 'aim' || current.moved) return;
    if (nativeEvent.timestamp - current.startedAt > TAP_MS) return;
    const reach = Math.max(BALL_RADIUS * 1.5, TAP_REACH_PX / layout.scale);
    const target = tapTarget(balls, layout.toTable(current.start), reach);
    if (target) aimAt(target);
  };

  const takeShot = () => {
    strike({ direction: aim.get(), power, tipOffset });
    setTipOffset(NO_SPIN);
  };

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <View style={styles.sidePanel}>
        <PauseButton onPress={openPause} />
        {players.map((player, index) => (
          <PlayerPanel
            key={player.id}
            player={player}
            group={state.groups[index]}
            ballsOnTable={ballsOnTable}
            active={!isOver && state.turn === index}
            onEight={isOnEight(state, index === 0 ? 0 : 1, ballsOnTable)}
          />
        ))}
        <View style={styles.spinSpot}>
          <SpinPicker value={tipOffset} onChange={setTipOffset} />
        </View>
      </View>

      <View style={styles.tableArea}>
        <View
          style={styles.tableFrame}
          onLayout={({ nativeEvent }) =>
            setArea({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })
          }
        >
          {area.width > 0 && (
            <View
              accessibilityHint={t('game.aimHint')}
              onStartShouldSetResponder={() => canAim}
              onResponderTerminationRequest={() => false}
              onResponderGrant={startTouch}
              onResponderMove={moveTouch}
              onResponderRelease={endTouch}
            >
              <PoolTable
                layout={layout}
                colors={theme.table}
                balls={balls}
                frames={frames}
                aim={aim}
                showAim={showAim}
                pull={pull}
                showPaths={aimAssist}
                placement={canAim ? state.ballInHand : null}
              />
            </View>
          )}
        </View>
        <AppText
          variant="caption"
          numberOfLines={1}
          accessibilityLiveRegion="polite"
          color={outcome?.foul ? theme.warning : theme.muted}
          style={styles.status}
        >
          {matchStatus(state, outcome, names, t, !isCpuTurn)}
        </AppText>
      </View>

      <View style={styles.controlPanel}>
        <PowerBar power={power} disabled={!canAim} onChange={changePower} onRelease={takeShot} />
        <FineAim disabled={!canAim} onTurn={turnAim} />
      </View>

      <MatchOverDialog
        players={players}
        state={state}
        unlocked={unlocked}
        saveFailed={saveFailed}
        onRematch={startRematch}
        onExit={() => setLeaving(true)}
      />
      <PauseMenu
        visible={paused && !isOver && isFocused}
        hasProgress={state.shots.length > 0}
        onResume={resume}
        onRestart={restartMatch}
        onHowToPlay={() => router.push('/how-to-play')}
        onExit={() => setLeaving(true)}
      />
    </SafeAreaView>
  );
}

function PlayersMissing() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.missing, { backgroundColor: theme.background }]}>
      <AppText>{t('game.playersMissing')}</AppText>
      <Button label={t('common.back')} icon="arrow-left" onPress={() => router.back()} />
    </View>
  );
}

export default function GameScreen() {
  const { player1, player2, level } = useLocalSearchParams<{
    player1?: string;
    player2?: string;
    level?: string;
  }>();
  const { players: repository, accounts } = useRepositories();
  const { t } = useTranslation();
  const [players, setPlayers] = useState<MatchPlayers | 'missing' | null>(null);
  const cpuLevel = level === undefined ? null : Number(level);
  const validLevel =
    cpuLevel === null ||
    (Number.isInteger(cpuLevel) && cpuLevel >= MIN_LEVEL && cpuLevel <= MAX_LEVEL);
  const cpuName = cpuLevel === null ? '' : t('cpu.name', { level: cpuLevel });

  useEffect(() => {
    const ids = cpuLevel === null ? [Number(player1), Number(player2)] : [Number(player1)];
    const validIds = validLevel && ids.every(Number.isInteger) && ids[0] !== ids[1];
    let active = true;

    const load = async (): Promise<MatchPlayers | null> => {
      if (!validIds) return null;
      if (cpuLevel !== null) {
        const player = (await accounts.isAccount(ids[0])) ? await repository.getById(ids[0]) : null;
        return player ? [player, cpuOpponent(cpuName)] : null;
      }
      const [first, second] = await Promise.all(ids.map((id) => repository.getById(id)));
      return first && second ? [first, second] : null;
    };

    load()
      .catch(() => null)
      .then((found) => {
        if (active) setPlayers(found ?? 'missing');
      });
    return () => {
      active = false;
    };
  }, [player1, player2, cpuLevel, validLevel, cpuName, repository, accounts]);

  if (players === 'missing') return <PlayersMissing />;
  return players ? <Match players={players} cpuLevel={cpuLevel} /> : null;
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'row' },
  sidePanel: { width: 112, paddingVertical: 8, paddingLeft: 8, gap: 6 },
  spinSpot: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  pauseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableArea: { flex: 1, paddingTop: 4, paddingBottom: 4, paddingHorizontal: 4 },
  tableFrame: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  status: { textAlign: 'center', fontSize: 12, lineHeight: 16, paddingHorizontal: 8 },
  controlPanel: { width: 88, alignItems: 'center', paddingVertical: 8, paddingRight: 4, gap: 8 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
