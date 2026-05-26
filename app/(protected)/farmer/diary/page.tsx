import { redirect } from "next/navigation";

// Bảng nhật ký cũ dùng dữ liệu mẫu (data/mockData). Nhật ký thật nằm trong từng mùa vụ.
export default function FarmerDiaryPage() {
    redirect("/farmer/farms");
}
