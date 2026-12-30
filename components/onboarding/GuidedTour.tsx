"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ConfigProvider, Tour } from "antd";
import type { TourProps } from "antd";
import viVN from "antd/locale/vi_VN";
import { X } from "lucide-react";

import { TOUR_CLASS, TOUR_THEME } from "@/components/onboarding/tourTheme";
import { Button } from "@/components/ui/button";

export type GuidedTourStep = {
  /** id hoặc data-tour của phần cần chỉ. Bỏ trống: thẻ nằm giữa màn hình. */
  targetId?: string;
  title: string;
  description: ReactNode;
};

type GuidedTourProps = {
  steps: GuidedTourStep[];
  open: boolean;
  /** Gọi khi bấm Xong, Để sau, nút đóng hoặc phím Esc. */
  onFinish: () => void;
};

const WAIT_STEP_MS = 200;
const WAIT_MAX_MS = 4000;

/** Lấy phần tử đang hiện: menu máy tính và menu điện thoại dùng chung một data-tour. */
export function findTourTarget(id: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(
    `[id="${id}"], [data-tour="${id}"]`,
  );
  let found =
    Array.from(nodes).find((node) => node.getClientRects().length > 0) ?? null;
  // Danh sách hoặc form dài hơn nửa màn hình: chỉ vào phần đầu, nếu không thẻ sẽ rơi ra ngoài.
  while (found && found.offsetHeight > window.innerHeight / 2) {
    const head = Array.from(found.children).find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement && child.offsetHeight > 0,
    );
    if (!head) break;
    found = head;
  }
  return found;
}

/** Phần nằm nửa dưới màn hình thì thẻ bật lên trên, và ngược lại. */
function placementFor(id: string): "top" | "bottom" {
  const rect = findTourTarget(id)?.getBoundingClientRect();
  if (!rect) return "bottom";
  return rect.top > window.innerHeight - rect.bottom ? "top" : "bottom";
}

export default function GuidedTour({ steps, open, onFinish }: GuidedTourProps) {
  /** Các bước có thật trên trang lúc mở; null khi còn chờ dữ liệu tải xong. */
  const [ready, setReady] = useState<GuidedTourStep[] | null>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!open) return;
    let waited = 0;
    const id = window.setInterval(() => {
      waited += WAIT_STEP_MS;
      const present = steps.filter(
        (s) => !s.targetId || findTourTarget(s.targetId),
      );
      if (present.length < steps.length && waited < WAIT_MAX_MS) return;
      window.clearInterval(id);
      if (present.length > 0) {
        setCurrent(0);
        setReady(present);
      }
    }, WAIT_STEP_MS);
    return () => {
      window.clearInterval(id);
      setReady(null);
    };
    // Chỉ dò lại khi mở: `steps` thường là mảng viết thẳng trong JSX, đổi tham chiếu mỗi lần render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const active = open && ready !== null;
  const activeTargetId = ready?.[current]?.targetId;

  // Đổi tab hoặc trang lúc đang xem: phần được chỉ biến mất thì đóng luôn, không để thẻ mồ côi.
  useEffect(() => {
    if (!active || !activeTargetId) return;
    const id = window.setInterval(() => {
      if (!findTourTarget(activeTargetId)) onFinish();
    }, WAIT_STEP_MS);
    return () => window.clearInterval(id);
  }, [active, activeTargetId, onFinish]);

  // Đưa focus vào thẻ để dùng được bằng bàn phím; chờ thẻ hiện xong mới focus được.
  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => {
      document
        .querySelector<HTMLElement>("[data-tour-next]")
        ?.focus({ preventScroll: true });
    }, 150);
    return () => window.clearTimeout(id);
  }, [active, current]);

  const tourSteps = useMemo((): TourProps["steps"] => {
    return (ready ?? []).map(({ targetId, title, description }) => ({
      title,
      description,
      ...(targetId
        ? {
            target: () => findTourTarget(targetId) as HTMLElement,
            placement: placementFor(targetId),
          }
        : { target: null }),
    }));
  }, [ready]);

  const renderActions = useCallback(
    (_: ReactNode, { current: index, total }: { current: number; total: number }) => {
      const last = index === total - 1;
      return (
        <div className="flex items-center gap-2">
          {index > 0 ? (
            <Button variant="ghost" size="lg" onClick={() => setCurrent(index - 1)}>
              Quay lại
            </Button>
          ) : total > 1 ? (
            <Button variant="ghost" size="lg" onClick={onFinish}>
              Để sau
            </Button>
          ) : null}
          <Button
            key={index}
            data-tour-next
            size="lg"
            className="min-w-20"
            onClick={() => (last ? onFinish() : setCurrent(index + 1))}
          >
            {last ? "Xong" : "Tiếp"}
          </Button>
        </div>
      );
    },
    [onFinish],
  );

  if (!active) return null;

  return (
    <ConfigProvider locale={viVN} theme={TOUR_THEME}>
      <Tour
        open
        current={current}
        onChange={setCurrent}
        onClose={onFinish}
        steps={tourSteps}
        zIndex={10800}
        gap={{ offset: 6, radius: 12 }}
        mask={{ color: "hsl(150 25% 10% / 0.6)" }}
        rootClassName={TOUR_CLASS}
        closable={{
          closeIcon: <X className="size-4" aria-hidden />,
          "aria-label": "Đóng hướng dẫn",
        }}
        indicatorsRender={(index, total) => (
          <span className="text-sm tabular-nums text-muted-foreground">
            Bước {index + 1}/{total}
          </span>
        )}
        actionsRender={renderActions}
      />
    </ConfigProvider>
  );
}
