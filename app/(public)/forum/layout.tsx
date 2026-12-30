import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Diễn đàn",
};

export default function ForumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
