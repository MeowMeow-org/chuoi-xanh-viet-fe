import { redirect } from "next/navigation";

// Trang tra cứu dùng chung cho mọi người (khách và người mua): /trace
export default function ConsumerTracePage() {
  redirect("/trace");
}
