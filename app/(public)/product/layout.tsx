import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sản phẩm",
};

export default function ProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
