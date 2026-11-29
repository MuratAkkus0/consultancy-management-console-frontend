"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OnboardingContractPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/onboarding/success");
  }, [router]);

  return null;
}
