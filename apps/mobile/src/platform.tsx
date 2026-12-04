import React from "react";
import { AnchoredBanner, useAppBootstrap } from "@seorilabs/app-mobile-kit";
import type { AdConsentState, KeyValueStoragePort } from "@seorilabs/product-core";

export type PlatformServices = {
  ready: boolean;
  consent: AdConsentState;
  storage: Pick<KeyValueStoragePort, "getString" | "setString">;
  openPrivacyOptions: () => Promise<AdConsentState>;
};

const bannerOnlyPolicy = { maxAppOpenPerDay: 0 };

export function usePracticePlatform(): PlatformServices {
  return useAppBootstrap({ appSlug: "fretrelay", dbName: "fretrelay.db", adPolicy: bannerOnlyPolicy });
}

export function HistoryBanner({ canRequestAds }: { canRequestAds: boolean }) {
  const hasReleaseUnit = Boolean(process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID?.trim());
  return <AnchoredBanner canRequestAds={canRequestAds && (__DEV__ || hasReleaseUnit)} backgroundColor="#F6F3E8" dividerColor="#BFC8B9" />;
}
