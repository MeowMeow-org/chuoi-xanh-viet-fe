import type { ThemeConfig } from "antd";

/** Tour antd dùng màu và font của app thay cho xanh dương mặc định. */
export const TOUR_THEME: ThemeConfig = {
  token: {
    colorPrimary: "#22c55e", // = --primary hsl(142, 71%, 45%)
    borderRadius: 10,
    borderRadiusLG: 16,
    colorText: "hsl(150, 10%, 15%)", // = --foreground
    fontFamily: "inherit",
  },
};

/** Khoảng cách và cỡ chữ của thẻ hướng dẫn (antd mặc định 14px, sát lề). */
export const TOUR_CLASS = [
  "max-md:[&_.ant-tour-panel]:px-3",
  "[&_.ant-tour-section]:w-[min(23rem,calc(100vw-2rem))]",
  "[&_.ant-tour-header]:px-5! [&_.ant-tour-header]:pt-5! [&_.ant-tour-header]:pb-0!",
  "[&_.ant-tour-title]:pr-8 [&_.ant-tour-title]:text-lg [&_.ant-tour-title]:font-bold! [&_.ant-tour-title]:leading-snug",
  "[&_.ant-tour-description]:px-5! [&_.ant-tour-description]:pt-1.5! [&_.ant-tour-description]:text-[15px] [&_.ant-tour-description]:leading-relaxed",
  "[&_.ant-tour-footer]:items-center [&_.ant-tour-footer]:px-5! [&_.ant-tour-footer]:pt-4! [&_.ant-tour-footer]:pb-4!",
  "[&_.ant-tour-close]:top-3! [&_.ant-tour-close]:end-3! [&_.ant-tour-close]:size-9! [&_.ant-tour-close]:rounded-lg!",
].join(" ");
