import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { useSession } from '@/account/SessionProvider';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Screen } from '@/components/Screen';
import { useRepositories } from '@/db/DatabaseProvider';
import type { PlayerInput } from '@/db/repositories/playerRepository';
import { useFocusedQuery } from '@/db/useFocusedQuery';
import { useTranslation } from '@/i18n/useTranslation';
import { PlayerForm } from '@/players/PlayerForm';

export default function EditPlayerScreen() {
  const { t } = useTranslation();
  const { players } = useRepositories();
  const { accountId, logOut } = useSession();
  const playerId = Number(useLocalSearchParams<{ id: string }>().id);
  const player = useFocusedQuery(useCallback(() => players.getById(playerId), [players, playerId]));
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const updatePlayer = async (values: PlayerInput) => {
    await players.update(playerId, values);
    router.back();
  };

  const deletePlayer = async () => {
    setIsConfirmingDelete(false);
    await players.remove(playerId);
    if (playerId === accountId) await logOut();
    router.dismiss(2);
  };

  return (
    <Screen title={t('playerForm.editTitle')}>
      {player && (
        <>
          <PlayerForm
            initialValues={player}
            isNameTaken={(name) => players.isNameTaken(name, playerId)}
            onSubmit={updatePlayer}
            onDelete={() => setIsConfirmingDelete(true)}
          />
          <ConfirmDialog
            visible={isConfirmingDelete}
            title={t('playerForm.deleteTitle', { name: player.name })}
            description={t('playerForm.deleteDescription')}
            confirmLabel={t('common.delete')}
            onConfirm={deletePlayer}
            onCancel={() => setIsConfirmingDelete(false)}
          />
        </>
      )}
    </Screen>
  );
}
