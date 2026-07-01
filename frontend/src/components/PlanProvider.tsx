"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, apiUrl } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import {
  DEFAULT_FEATURES,
  FeatureKey,
  PlanFeatures,
  PublicConfig,
  UserFeatures,
  hasFeature,
} from "@/lib/features";

interface PlanContextValue {
  publicConfig: PublicConfig | null;
  userFeatures: UserFeatures | null;
  loading: boolean;
  refresh: () => Promise<void>;
  canUse: (key: FeatureKey) => boolean;
  isPremiumTab: (tabId: string) => boolean;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [publicConfig, setPublicConfig] = useState<PublicConfig | null>(null);
  const [userFeatures, setUserFeatures] = useState<UserFeatures | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const pubRes = await fetch(apiUrl("/config/public"));
      if (pubRes.ok) {
        const data = await pubRes.json();
        setPublicConfig(data);
      }

      if (isAuthenticated()) {
        const featRes = await apiFetch("/config/features");
        if (featRes.ok) {
          setUserFeatures(await featRes.json());
        }
      } else {
        setUserFeatures(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const features: PlanFeatures =
    userFeatures?.features ?? (isAuthenticated() ? DEFAULT_FEATURES : DEFAULT_FEATURES);

  const canUse = useCallback(
    (key: FeatureKey) => {
      if (!isAuthenticated()) return false;
      return hasFeature(features, key);
    },
    [features]
  );

  const isPremiumTab = useCallback(
    (tabId: string) => tabId === "monitoring" && isAuthenticated() && !canUse("monitoring"),
    [canUse]
  );

  return (
    <PlanContext.Provider
      value={{ publicConfig, userFeatures, loading, refresh, canUse, isPremiumTab }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan() {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error("usePlan must be used within PlanProvider");
  return ctx;
}
