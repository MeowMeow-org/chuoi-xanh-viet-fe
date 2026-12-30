"use client";

import FarmerWorkflowTour from "@/components/onboarding/FarmerWorkflowTour";
import { FARMER_DIARY_ONBOARDING_KEY } from "@/lib/onboarding/farmerKeys";

/**
 * Tour trang nhật ký: tab + form ghi nhật ký (editor).
 */
export default function FarmerDiaryOnboarding() {
  return (
    <FarmerWorkflowTour
      storageKey={FARMER_DIARY_ONBOARDING_KEY}
      openDelayMs={500}
      steps={[
        {
          targetId: "onboarding-diary-form",
          title: "Ghi một việc vừa làm",
          description:
            "Chọn mùa vụ, loại công việc, thêm ảnh nếu có rồi bấm Ghi nhật ký. Ngày giờ và vị trí được điền sẵn.",
        },
      ]}
    />
  );
}
