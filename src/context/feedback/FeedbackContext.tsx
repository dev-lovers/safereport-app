import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Button, Dialog, Portal, Snackbar, Text } from 'react-native-paper';

import { FeedbackContextData, NotifyOptions, ToastOptions } from '../types';

const FeedbackContext = createContext<FeedbackContextData | null>(null);

export const FeedbackProvider = ({ children }: { children: ReactNode }) => {
  const queueRef = useRef<NotifyOptions[]>([]);
  const [current, setCurrent] = useState<NotifyOptions | null>(null);
  const processingRef = useRef(false);

  const processQueue = useCallback(() => {
    if (processingRef.current) return;
    processingRef.current = true;
    const next = queueRef.current.shift() || null;
    setCurrent(next);
  }, []);

  const notify = useCallback(
    (opts: NotifyOptions) => {
      queueRef.current.push({
        title: opts.title,
        message: opts.message,
        actions: opts.actions && opts.actions.length > 0 ? opts.actions : [{ label: 'OK' }],
      });
      processQueue();
    },
    [processQueue],
  );

  const onDismissDialog = useCallback(() => {
    setCurrent(null);
    processingRef.current = false;
    if (queueRef.current.length > 0) processQueue();
  }, [processQueue]);

  const [snackbar, setSnackbar] = useState<{
    visible: boolean;
    message: string;
    duration: number;
    action?: { label: string; onPress?: () => void };
  }>({
    visible: false,
    message: '',
    duration: 3000,
  });

  const toast = useCallback((opts: ToastOptions) => {
    setSnackbar({
      visible: true,
      message: opts.message,
      duration: opts.duration ?? 3000,
      action: opts.action ?? { label: 'Fechar' },
    });
  }, []);

  const value = useMemo<FeedbackContextData>(() => ({ notify, toast }), [notify, toast]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <Portal>
        <Dialog visible={!!current} onDismiss={onDismissDialog}>
          {current?.title ? <Dialog.Title>{current.title}</Dialog.Title> : null}
          <Dialog.Content>
            <Text variant="bodyMedium">{current?.message}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            {(current?.actions ?? []).map((a, idx) => (
              <Button
                key={`${a.label}-${idx}`}
                onPress={() => {
                  try {
                    a.onPress?.();
                  } finally {
                    onDismissDialog();
                  }
                }}
              >
                {a.label}
              </Button>
            ))}
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar(s => ({ ...s, visible: false }))}
        duration={snackbar.duration}
        action={{
          label: snackbar.action?.label ?? 'Fechar',
          onPress: () => {
            snackbar.action?.onPress?.();
            setSnackbar(s => ({ ...s, visible: false }));
          },
        }}
      >
        {snackbar.message}
      </Snackbar>
    </FeedbackContext.Provider>
  );
};

export function useFeedbackContext() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedbackContext deve ser usado dentro de um FeedbackProvider.');
  return ctx;
}
