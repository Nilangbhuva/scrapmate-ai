import { SiteHeader } from "@/app/components/site-header";
import { ChatInterface } from "@/app/components/chat-interface";

export const metadata = { title: "AI Assistant — ScrapMate AI" };

export default function ChatPage() {
  return <main className="app-shell chat-app-shell"><SiteHeader active="chat" /><ChatInterface /></main>;
}
