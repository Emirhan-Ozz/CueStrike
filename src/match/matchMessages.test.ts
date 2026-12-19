import { translate } from '@/i18n/translate';
import { createMatch, judgeShot } from '@/rules/eightBall';

import { matchStatus } from './matchMessages';

const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
  translate('en', key, params);
const names: [string, string] = ['Ada', 'Bora'];

it('asks the breaker to place the cue ball behind the head string, unless the computer breaks', () => {
  expect(matchStatus(createMatch(0), null, names, t)).toBe(
    `${t('game.break', { name: 'Ada' })} · ${t('game.placeKitchen')}`,
  );
  expect(matchStatus(createMatch(1), null, names, t, false)).toBe(
    t('game.break', { name: 'Bora' }),
  );
});

it('gives the next player ball in hand behind the head string after a break scratch', () => {
  const balls = Array.from({ length: 16 }, (_, ball) => ball);
  const { state, outcome } = judgeShot(createMatch(0), balls, [
    { type: 'ballHit', first: 0, second: 1, speed: 1 },
    { type: 'pocketed', ball: 0, pocket: 0 },
  ]);

  expect(matchStatus(state, outcome, names, t)).toBe(
    [t('game.foul.scratch'), t('game.turn', { name: 'Bora' }), t('game.placeKitchen')].join(' · '),
  );
});
