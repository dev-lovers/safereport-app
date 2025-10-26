import { type BusEvent } from '@types';
import * as Updates from 'expo-updates';

function friendlyOtaError(err: any): string {
  const raw = String(err?.message || '').toLowerCase();

  if (!raw) return 'Não foi possível verificar novas atualizações agora.';
  if (raw.includes('network') || raw.includes('internet') || raw.includes('fetch'))
    return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
  if (raw.includes('timeout') || raw.includes('timed out') || raw.includes('abort'))
    return 'Tempo esgotado ao verificar atualizações. Tente novamente.';
  if (raw.includes('disabled') || raw.includes('not enabled'))
    return 'Atualizações OTA estão desativadas nesta build.';
  if (raw.includes('401') || raw.includes('403'))
    return 'Sem autorização para verificar atualizações.';
  if (raw.includes('404')) return 'Servidor de atualização indisponível (404).';

  return 'Ocorreu um erro ao verificar novas atualizações. Tente novamente.';
}

export async function checkOtaAndPrompt(publish: BusEvent) {
  if (__DEV__) return;
  if (!Updates.isEnabled) return;

  try {
    const { isAvailable } = await Updates.checkForUpdateAsync();
    if (!isAvailable) return;

    const { isNew } = await Updates.fetchUpdateAsync();
    if (!isNew) return;

    publish({
      type: 'dialog',
      title: 'Atualização disponível',
      message: 'Uma nova versão foi baixada. Deseja reiniciar para aplicar agora?',
      actions: [
        { label: 'Depois' },
        {
          label: 'Reiniciar agora',
          onPress: async () => {
            await Updates.reloadAsync();
          },
        },
      ],
    });
  } catch (err: any) {
    publish({
      type: 'dialog',
      title: 'Falha ao verificar atualizações',
      message: friendlyOtaError(err),
      actions: [{ label: 'Tentar novamente', onPress: () => checkOtaAndPrompt(publish) }],
    });
  }
}
