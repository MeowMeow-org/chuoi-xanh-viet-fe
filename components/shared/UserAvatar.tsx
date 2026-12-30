import { cn } from "@/lib/utils";

/** Tên Việt: chữ cái đầu của tên gọi (từ cuối), ví dụ "Trần Thị Mai" → "M". */
function initialOf(name?: string | null) {
  const last = name?.trim().split(/\s+/).pop();
  return last ? last.charAt(0).toLocaleUpperCase("vi") : "?";
}

export function UserAvatar({
  name,
  src,
  className,
}: {
  name?: string | null;
  src?: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-sm font-semibold text-accent-foreground",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        initialOf(name)
      )}
    </span>
  );
}
