import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tra cứu nguồn gốc",
};

export default function TraceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
