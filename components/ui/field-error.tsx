import { CircleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

type FieldErrorProps = {
  /** Không có nội dung → không render gì, không chừa khoảng trống. */
  message?: React.ReactNode;
  /** Gắn với `aria-describedby` của ô nhập. */
  id?: string;
  className?: string;
};

/** Dòng báo lỗi dưới ô nhập, dùng chung cho mọi form. */
export function FieldError({ message, id, className }: FieldErrorProps) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className={cn(
        "m-0 flex items-start gap-1.5 text-[13px] font-medium leading-[18px] text-[hsl(0,72%,44%)] dark:text-[hsl(0,84%,72%)]",
        className,
      )}
    >
      <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="min-w-0">{message}</span>
    </p>
  );
}
