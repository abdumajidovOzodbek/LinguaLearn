
import { ChatBuddy } from "@/components/chat-buddy";

export function ChatPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">AI Chat Buddy</h1>
        <p className="text-slate-600">Practice conversations with your AI language partner</p>
      </div>
      <ChatBuddy />
    </div>
  );
}
