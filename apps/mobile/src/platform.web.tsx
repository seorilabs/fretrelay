import React from "react";
import { View } from "react-native";
import type { PlatformServices } from "./platform";

const webQA = process.env.EXPO_PUBLIC_FRETRELAY_WEB_QA === "1";
const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
const consent = { canRequestAds: webQA && params.get("consent") !== "denied", isPrivacyOptionsRequired: false };
const platform: PlatformServices = {
  ready: true,
  consent,
  storage: {
    async getString(key) { return window.localStorage.getItem(key); },
    async setString(key, value) { window.localStorage.setItem(key, value); },
  },
  async openPrivacyOptions() { return consent; },
};

export function usePracticePlatform() {
  return platform;
}

export function HistoryBanner({ canRequestAds }: { canRequestAds: boolean }) {
  return canRequestAds && params.get("noFill") !== "1" ? (
    <View testID="dev-history-banner" style={{ height: 50 }} />
  ) : null;
}
