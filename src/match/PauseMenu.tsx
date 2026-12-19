import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { useTranslation } from '@/i18n/useTranslation';
import { SettingSwitch } from '@/settings/SettingSwitch';
import { TableThemePicker } from '@/settings/TableThemePicker';
import { useTheme } from '@/theme/useTheme';

type LeaveAction = 'restart' | 'exit';

type PauseMenuProps = {
  visible: boolean;
  hasProgress: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHowToPlay: () => void;
  onExit: () => void;
};

export function PauseMenu({
  visible,
  hasProgress,
  onResume,
  onRestart,
  onHowToPlay,
  onExit,
}: PauseMenuProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [pending, setPending] = useState<LeaveAction | null>(null);

  const leave = (action: LeaveAction) => {
    setPending(null);
    if (action === 'restart') onRestart();
    else onExit();
  };

  const ask = (action: LeaveAction) => {
    if (hasProgress) setPending(action);
    else leave(action);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['landscape']}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={pending ? () => setPending(null) : onResume}
    >
      <View style={styles.backdrop}>
        <Card style={[styles.menu, { boxShadow: `0 0 24px ${theme.glow}` }]}>
          {pending ? (
            <View style={styles.column}>
              <AppText variant="title" accessibilityRole="header" style={styles.title}>
                {t(pending === 'restart' ? 'pause.confirmRestart' : 'pause.confirmExit')}
              </AppText>
              <AppText variant="caption" color={theme.warning}>
                {t('pause.notSaved')}
              </AppText>
              <Button
                label={t(pending === 'restart' ? 'pause.restart' : 'game.menu')}
                icon={pending === 'restart' ? 'restart' : 'home'}
                variant="danger"
                onPress={() => leave(pending)}
              />
              <Button
                label={t('common.cancel')}
                icon="arrow-left"
                variant="secondary"
                onPress={() => setPending(null)}
              />
            </View>
          ) : (
            <View style={styles.column}>
              <AppText variant="title" accessibilityRole="header" style={styles.title}>
                {t('pause.title')}
              </AppText>
              <Button label={t('pause.resume')} icon="play" onPress={onResume} />
              <Button
                label={t('pause.restart')}
                icon="restart"
                variant="secondary"
                onPress={() => ask('restart')}
              />
              <Button
                label={t('game.menu')}
                icon="home"
                variant="danger"
                onPress={() => ask('exit')}
              />
              {hasProgress && (
                <AppText variant="caption" color={theme.warning}>
                  {t('pause.notSaved')}
                </AppText>
              )}
            </View>
          )}
          <View style={[styles.column, styles.settings]}>
            <AppText variant="heading">{t('pause.settings')}</AppText>
            <SettingSwitch setting="sound" label={t('settings.sound')} />
            <SettingSwitch setting="haptics" label={t('settings.haptics')} />
            <SettingSwitch setting="aimAssist" label={t('settings.aimAssist')} />
            <AppText variant="label" style={styles.themeTitle}>
              {t('settings.theme')}
            </AppText>
            <TableThemePicker />
            <View style={styles.howTo} />
            <Button
              label={t('menu.howToPlay')}
              icon="help-circle-outline"
              variant="secondary"
              onPress={onHowToPlay}
            />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  menu: { width: 560, maxWidth: '100%', flexDirection: 'row', gap: 20, padding: 16 },
  column: { flex: 1, gap: 8, justifyContent: 'center' },
  title: { fontSize: 20, lineHeight: 26 },
  settings: { gap: 0 },
  themeTitle: { marginTop: 4, marginBottom: 6 },
  howTo: { height: 10 },
});
