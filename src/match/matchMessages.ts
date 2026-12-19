import type { TranslationKey, TranslationParams } from '@/i18n/translate';
import type { MatchState, ShotOutcome } from '@/rules/eightBall';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;
type Names = [string, string];

function shotMessage(outcome: ShotOutcome | null, names: Names, t: Translate) {
  if (!outcome) return null;
  if (outcome.foul) return t(`game.foul.${outcome.foul}` as const);
  if (outcome.groupAssigned) {
    return t(`game.assigned.${outcome.groupAssigned}` as const, { name: names[outcome.player] });
  }
  return outcome.respotEight ? t('game.eightRespotted') : null;
}

function turnMessage(state: MatchState, names: Names, t: Translate, hints: boolean) {
  if (state.winner !== null) return t('game.winner', { name: names[state.winner] });
  const name = names[state.turn];
  if (!hints) return t(state.isBreak ? 'game.break' : 'game.turn', { name });
  if (state.ballInHand === 'kitchen') {
    return `${t(state.isBreak ? 'game.break' : 'game.turn', { name })} · ${t('game.placeKitchen')}`;
  }
  if (state.ballInHand === 'table') return `${t('game.turn', { name })} · ${t('game.ballInHand')}`;
  return t(state.isBreak ? 'game.break' : 'game.turn', { name });
}

export function matchStatus(
  state: MatchState,
  outcome: ShotOutcome | null,
  names: Names,
  t: Translate,
  hints = true,
) {
  return [shotMessage(outcome, names, t), turnMessage(state, names, t, hints)]
    .filter((message) => message !== null)
    .join(' · ');
}
