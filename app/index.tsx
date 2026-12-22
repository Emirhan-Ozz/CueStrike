import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSession } from '@/account/SessionProvider';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { useRepositories } from '@/db/DatabaseProvider';
import { useFocusedQuery } from '@/db/useFocusedQuery';
import { useFeedback } from '@/feedback/useFeedback';
import { useTranslation } from '@/i18n/useTranslation';
import { useSettings } from '@/settings/SettingsProvider';
import { menuArt } from '@/theme/menuArt';
import { useTheme } from '@/theme/useTheme';

type MenuTileProps = { label: string; icon: IconName; href: Href };

function MenuTile({ label, icon, href }: MenuTileProps) {
  const theme = useTheme();
  const { vibrate } = useFeedback();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        vibrate('tap');
        router.push(href);
      }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: theme.surfaceRaised, borderColor: theme.border },
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={18} color={theme.text} />
      <AppText variant="label" numberOfLines={1} adjustsFontSizeToFit style={styles.tileLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

function AccountChip() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { accountId } = useSession();
  const { players } = useRepositories();
  const account = useFocusedQuery(
    useCallback(
      () => (accountId === null ? Promise.resolve(null) : players.getById(accountId)),
      [players, accountId],
    ),
  );
  const label = account?.name ?? t('menu.signIn');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={account ? `${t('account.title')}: ${label}` : label}
      onPress={() => router.push('/account')}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: theme.surfaceRaised, borderColor: theme.border },
        pressed && styles.pressed,
      ]}
    >
      <Icon
        name={account ? 'account-circle' : 'login'}
        size={18}
        color={account ? account.color : theme.text}
      />
      <AppText variant="label" numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function MenuScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const art = menuArt[useSettings().settings.theme];
  const titleGlow = { textShadowColor: theme.accent, textShadowRadius: theme.titleGlowRadius };

  return (
    <Screen background={art.background}>
      <AccountChip />
      <View style={styles.content}>
        <View style={[styles.half, styles.brand]}>
          <Image source={art.logo} style={styles.logo} contentFit="contain" accessible={false} />
          <AppText style={styles.title} accessibilityRole="header">
            Cue
            <AppText style={[styles.title, titleGlow]} color={theme.accent}>
              Strike
            </AppText>
          </AppText>
          <AppText color={theme.muted} style={styles.tagline}>
            {t('menu.tagline')}
          </AppText>
        </View>

        <View style={[styles.half, styles.actions]}>
          <View style={styles.modes}>
            <View style={styles.mode}>
              <Button
                label={t('menu.vsComputer')}
                icon="robot-happy"
                onPress={() => router.push('/cpu')}
              />
            </View>
            <View style={styles.mode}>
              <Button
                label={t('menu.twoPlayers')}
                icon="account-multiple"
                variant="secondary"
                onPress={() => router.push('/match/new')}
              />
            </View>
          </View>
          <View style={styles.tiles}>
            <MenuTile label={t('menu.history')} icon="history" href="/history" />
            <MenuTile label={t('menu.leaderboard')} icon="podium" href="/leaderboard" />
            <MenuTile label={t('menu.players')} icon="account-group" href="/players" />
            <MenuTile label={t('menu.howToPlay')} icon="help-circle-outline" href="/how-to-play" />
            <MenuTile label={t('menu.settings')} icon="cog" href="/settings" />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 32 },
  half: { flex: 1, width: '100%', alignItems: 'center' },
  brand: { justifyContent: 'flex-end', paddingBottom: 26 },
  logo: { width: 104, height: 104, marginVertical: -14 },
  title: { fontSize: 44, lineHeight: 54, fontWeight: '900', paddingHorizontal: 16 },
  tagline: { fontSize: 13, lineHeight: 17, marginTop: -4 },
  actions: { maxWidth: 560, justifyContent: 'flex-start', paddingTop: 16, gap: 10 },
  modes: { flexDirection: 'row', width: '100%', maxWidth: 420, gap: 10 },
  mode: { flex: 1 },
  chip: {
    position: 'absolute',
    top: 10,
    left: 16,
    zIndex: 1,
    maxWidth: 200,
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1,
  },
  tiles: { flexDirection: 'row', alignSelf: 'stretch', gap: 10 },
  tile: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tileLabel: { fontSize: 13, lineHeight: 16 },
  pressed: { opacity: 0.75 },
});
