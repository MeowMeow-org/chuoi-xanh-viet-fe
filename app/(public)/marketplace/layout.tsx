import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chợ nông sản",
};

export default function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
