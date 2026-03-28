import type { NavigatorScreenParams } from '@react-navigation/native';

import type { BookingRecord } from '../api/booking';

export type ProfileStackParamList = {
  ProfileHome: undefined;
  Referral: undefined;
  SavedAddresses: undefined;
  HelpSupport: undefined;
};

export type TabParamList = {
  Home: undefined;
  Bookings: undefined;
  Wallet: undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  OTP: { phoneNumber: string };
  MainTabs: NavigatorScreenParams<TabParamList> | undefined;
  ServiceDetail: { slug?: string };
  Booking: {
    serviceSlug?: string;
    serviceTitle?: string;
    basePrice?: number;
    totalPrice?: number;
    selectedAddonIds?: string[];
  };
  Confirmation: { booking?: BookingRecord };
  BookingChat: { bookingId: string };
  LiveTracking: { bookingId: string };
  RateBooking: { bookingId: string };
};
