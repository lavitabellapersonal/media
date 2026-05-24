// /agent 是 alpha 调试入口的旧路径,正式智能创作用 /chat。
// 这里立即重定向到 /chat,保留 /agent 作书签的兼容。
import { redirect } from 'next/navigation';

export default function AgentRedirect() {
  redirect('/chat');
}
