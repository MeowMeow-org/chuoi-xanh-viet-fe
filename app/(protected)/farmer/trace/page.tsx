import { redirect } from "next/navigation";

// Trang cũ dùng dữ liệu mẫu (data/mockData), không có link nào trỏ tới.
// Truy xuất thật của từng lô nằm trong trang mùa vụ.
export default function FarmerTracePage() {
    redirect("/farmer/farms");
}
