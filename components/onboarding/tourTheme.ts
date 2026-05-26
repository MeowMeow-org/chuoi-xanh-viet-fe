import type { ThemeConfig } from "antd";

/** Tour antd dùng màu và font của app thay cho xanh dương mặc định. */
export const TOUR_THEME: ThemeConfig = {
  token: {
    colorPrimary: "#22c55e", // = --primary hsl(142, 71%, 45%)
    colorPrimaryHover: "#16a34a",
    colorPrimaryActive: "#15803d",
    borderRadius: 10,
    fontFamily: "inherit",
  },
};
