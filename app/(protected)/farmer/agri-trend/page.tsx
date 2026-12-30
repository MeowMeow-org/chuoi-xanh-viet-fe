import { AgriTrendView } from "@/components/agri-trend/AgriTrendView";

export default function FarmerAgriTrendPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
      <AgriTrendView showTour />
    </div>
  );
}
