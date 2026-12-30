import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build ra bundle standalone để Docker image chỉ cần node + .next/standalone,
  // giảm kích thước container xuống ~100MB thay vì mang cả node_modules.
  output: "standalone",
  // Đường dẫn cũ: mã QR đã in trên bao bì và link đã chia sẻ vẫn phải mở được.
  async redirects() {
    return [
      { source: "/truy-xuat", destination: "/trace", permanent: true },
      { source: "/truy-xuat/:code", destination: "/trace/:code", permanent: true },
    ];
  },
};

export default nextConfig;
