import type { Metadata } from "next";

import { AgriTrendView } from "@/components/agri-trend/AgriTrendView";
import ConsumerLayout from "@/components/layout/ConsumerLayout";

export const metadata: Metadata = {
  title: "Xu hướng nông nghiệp | Chuỗi Xanh Việt",
};

export default function PublicTrendsPage() {
  return (
    <ConsumerLayout>
      <div className="container py-6 pb-20 md:pb-8">
        <AgriTrendView />
      </div>
    </ConsumerLayout>
  );
}
