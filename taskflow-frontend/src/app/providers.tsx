import type { ReactNode } from 'react';
import { App as AntApp, ConfigProvider } from 'antd';
import { Provider } from 'react-redux';
import { store as defaultStore, type AppStore } from './store.ts';
import { theme } from './theme.ts';

interface ProvidersProps {
  children: ReactNode;
  /** Tests pass a fresh store; the app uses the default one. */
  store?: AppStore;
}

/** Everything the whole app sits inside: data (Redux) and Ant Design. */
export function Providers({ children, store = defaultStore }: ProvidersProps) {
  return (
    <Provider store={store}>
      <ConfigProvider theme={theme}>
        <AntApp>{children}</AntApp>
      </ConfigProvider>
    </Provider>
  );
}
