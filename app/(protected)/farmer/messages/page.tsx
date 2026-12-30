"use client";

import { ChatView } from "@/components/chat/ChatView";

export default function FarmerMessagesPage() {
  return (
    <ChatView
      basePath="/farmer/messages"
      param="chat"
      storageKey="farmer_last_conversation"
      emptyHint="Khi khách nhắn hỏi sản phẩm của bạn, tin nhắn sẽ hiện ở đây."
    />
  );
}
