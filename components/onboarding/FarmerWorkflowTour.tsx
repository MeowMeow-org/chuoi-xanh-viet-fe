"use client";

import { useCallback, useEffect, useState } from "react";

import GuidedTour, {
  type GuidedTourStep,
} from "@/components/onboarding/GuidedTour";
import {
  FARMER_ONBOARDING_REPLAY_EVENT,
  FARMER_SHELL_ONBOARDING_DONE_EVENT,
  FARMER_SHELL_ONBOARDING_KEY,
  readOnboardingFlag,
  writeOnboardingFlag,
} from "@/lib/onboarding/farmerKeys";

type FarmerWorkflowTourProps = {
  storageKey: string;
  steps: GuidedTourStep[];
  openDelayMs?: number;
};

/** Tour theo trang: chỉ mở một lần, sau khi tour chung đã xong. */
export default function FarmerWorkflowTour({
  storageKey,
  steps,
  openDelayMs = 450,
}: FarmerWorkflowTourProps) {
  const [shellDone, setShellDone] = useState(() =>
    readOnboardingFlag(FARMER_SHELL_ONBOARDING_KEY),
  );
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onDone = () => setShellDone(true);
    const onReplay = () => {
      setShellDone(false);
      setOpen(false);
    };
    window.addEventListener(FARMER_SHELL_ONBOARDING_DONE_EVENT, onDone);
    window.addEventListener(FARMER_ONBOARDING_REPLAY_EVENT, onReplay);
    return () => {
      window.removeEventListener(FARMER_SHELL_ONBOARDING_DONE_EVENT, onDone);
      window.removeEventListener(FARMER_ONBOARDING_REPLAY_EVENT, onReplay);
    };
  }, []);

  useEffect(() => {
    if (!shellDone || readOnboardingFlag(storageKey)) return;
    const t = window.setTimeout(() => setOpen(true), openDelayMs);
    return () => window.clearTimeout(t);
  }, [shellDone, storageKey, openDelayMs]);

  const finish = useCallback(() => {
    setOpen(false);
    writeOnboardingFlag(storageKey);
  }, [storageKey]);

  return <GuidedTour steps={steps} open={open} onFinish={finish} />;
}
