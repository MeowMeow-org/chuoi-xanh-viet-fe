"use client";

import { useCallback, useEffect, useState } from "react";

import GuidedTour, {
  type GuidedTourStep,
} from "@/components/onboarding/GuidedTour";
import {
  dispatchShellOnboardingComplete,
  FARMER_ONBOARDING_REPLAY_EVENT,
  FARMER_SHELL_ONBOARDING_KEY,
  readOnboardingFlag,
  writeOnboardingFlag,
} from "@/lib/onboarding/farmerKeys";

/** Đường đi thật của một vụ: từ khai báo nông trại đến lúc bán được hàng. */
const ROUTE = [
  { name: "Tạo nông trại", detail: "tên, diện tích, địa chỉ" },
  { name: "Mở mùa vụ", detail: "rồi ghi nhật ký mỗi lần ra đồng" },
  { name: "Đăng nhật ký", detail: "thu hoạch xong, chia lô lấy mã QR" },
  { name: "Mở gian hàng", detail: "đăng sản phẩm và nhận đơn" },
];

function SeasonRoute() {
  return (
    <ol className="mt-3">
      {ROUTE.map((stop, index) => (
        <li key={stop.name} className="relative flex gap-3 pb-4 last:pb-0">
          {index < ROUTE.length - 1 && (
            <span
              aria-hidden
              className="absolute bottom-0 left-3.25 top-7 w-0.5 bg-primary/25"
            />
          )}
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold tabular-nums text-secondary-foreground"
          >
            {index + 1}
          </span>
          <span className="leading-snug">
            <span className="block font-semibold">{stop.name}</span>
            <span className="block text-sm text-muted-foreground">
              {stop.detail}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const STEPS: GuidedTourStep[] = [
  {
    title: "Đường đi của một vụ",
    description: <SeasonRoute />,
  },
  {
    targetId: "farmer-nav-farms",
    title: "Bắt đầu ở Nông trại",
    description:
      "Mùa vụ, nhật ký và chứng chỉ đều nằm bên trong từng nông trại, nên hãy tạo nông trại trước.",
  },
  {
    targetId: "farmer-nav-marketplace",
    title: "Bán ở Gian hàng",
    description:
      "Mỗi nông trại mở được một gian hàng. Giá, tồn kho và ảnh sản phẩm sửa ở đây.",
  },
  {
    targetId: "onboarding-farmer-actions",
    title: "Có khách thì xem góc này",
    description:
      "Lần lượt là thông báo, tin nhắn và đơn hàng (hình cái hộp). Đơn mới cần bạn xác nhận thì mới giao được.",
  },
];

export default function FarmerShellOnboarding() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(FARMER_ONBOARDING_REPLAY_EVENT, show);
    const timer = readOnboardingFlag(FARMER_SHELL_ONBOARDING_KEY)
      ? undefined
      : window.setTimeout(show, 400);
    return () => {
      window.removeEventListener(FARMER_ONBOARDING_REPLAY_EVENT, show);
      window.clearTimeout(timer);
    };
  }, []);

  const finish = useCallback(() => {
    setOpen(false);
    writeOnboardingFlag(FARMER_SHELL_ONBOARDING_KEY);
    dispatchShellOnboardingComplete();
  }, []);

  return <GuidedTour steps={STEPS} open={open} onFinish={finish} />;
}
