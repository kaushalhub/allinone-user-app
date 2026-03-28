import type { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';

import type { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), 'cleanswift://'],
  config: {
    screens: {
      Splash: '',
      Onboarding: 'onboarding',
      Login: 'login',
      OTP: 'otp',
      MainTabs: {
        path: 'tabs',
        screens: {
          Home: 'home',
          Bookings: 'bookings',
          Wallet: 'wallet',
          Profile: {
            path: 'profile',
            screens: {
              ProfileHome: '',
              Referral: 'referral',
              SavedAddresses: 'addresses',
              HelpSupport: 'help',
            },
          },
        },
      },
      ServiceDetail: 'service/:slug',
      Booking: 'book',
      Confirmation: 'confirmation',
      BookingChat: 'chat/:bookingId',
      LiveTracking: 'track/:bookingId',
      RateBooking: 'rate/:bookingId',
    },
  },
};
