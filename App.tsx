import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { useEffect, useRef } from 'react';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RootNavigator } from './src/navigation/RootNavigator';
import { linking } from './src/navigation/linking';
import { isExpoGo } from './src/utils/isExpoGo';
import { setPendingReferralCode } from './src/store/pendingReferral';
import type { RootStackParamList } from './src/navigation/types';

export default function App() {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const handledInitialUrl = useRef(false);

  useEffect(() => {
    const handleUrl = async (url: string) => {
      const parsed = Linking.parse(url);
      const path = (parsed.path || '').replace(/^\//, '');
      const code = parsed.queryParams?.code;
      if (path === 'referral' && code) {
        await setPendingReferralCode(String(code));
        return;
      }
      if (path.startsWith('service/')) {
        const slug = path.slice('service/'.length).split('/')[0];
        if (slug && navigationRef.isReady()) {
          navigationRef.navigate('ServiceDetail', { slug });
        }
      }
    };

    const sub = Linking.addEventListener('url', ({ url }) => {
      void handleUrl(url);
    });

    return () => sub.remove();
  }, [navigationRef]);

  useEffect(() => {
    if (isExpoGo()) return;

    let subscription: { remove: () => void } | undefined;
    let cancelled = false;

    void import('expo-notifications').then((Notifications) => {
      if (cancelled) return;
      subscription = Notifications.addNotificationResponseReceivedListener(() => {
        if (navigationRef.isReady()) {
          navigationRef.navigate('MainTabs', { screen: 'Bookings' });
        }
      });
    });

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [navigationRef]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer
          ref={navigationRef}
          linking={linking}
          onReady={() => {
            if (handledInitialUrl.current) return;
            handledInitialUrl.current = true;
            void Linking.getInitialURL().then((url) => {
              if (!url) return;
              const parsed = Linking.parse(url);
              const path = (parsed.path || '').replace(/^\//, '');
              const code = parsed.queryParams?.code;
              if (path === 'referral' && code) {
                void setPendingReferralCode(String(code));
              }
              if (path.startsWith('service/')) {
                const slug = path.slice('service/'.length).split('/')[0];
                if (slug && navigationRef.isReady()) {
                  navigationRef.navigate('ServiceDetail', { slug });
                }
              }
            });
          }}
        >
          <StatusBar style="dark" />
          <RootNavigator />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
