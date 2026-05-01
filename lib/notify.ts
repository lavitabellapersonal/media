// OS desktop notification（当前只支持 macOS；其它平台降级为 console.log）
import { exec } from 'child_process';
import { platform } from 'os';

export function osNotify(title: string, message: string, subtitle?: string) {
  if (platform() !== 'darwin') {
    // eslint-disable-next-line no-console
    console.log(`[notify] ${title}: ${message}`);
    return;
  }
  // macOS osascript
  const esc = (s: string) => s.replace(/"/g, '\\"').replace(/\\/g, '\\\\');
  const script = subtitle
    ? `display notification "${esc(message)}" with title "${esc(title)}" subtitle "${esc(subtitle)}" sound name "default"`
    : `display notification "${esc(message)}" with title "${esc(title)}" sound name "default"`;
  exec(`osascript -e '${script}'`, (err) => {
    if (err) {
      // eslint-disable-next-line no-console
      console.error('[notify] osascript failed:', err.message);
    }
  });
}
