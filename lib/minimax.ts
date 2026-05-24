// Minimax 声音克隆 + TTS HTTP 客户端 · 国内域名 minimaxi.com
//
// 2026-05-16 v1.1 修:
//   - 之前用了国际域名 api.minimax.io → "login fail" 错误
//   - 改用国内 api.minimaxi.com + 必须带 GroupId query param
//   - 跟 v2 lib/video/tts-minimax.ts 同款配置(v2 已验证可用)
//
// 必需 env:
//   MINIMAX_API_KEY=sk-api-xxx       (Bearer token)
//   MINIMAX_GROUP_ID=20313804xxx     (URL query param)
// 可选 env:
//   MINIMAX_VOICE_ID=male-qn-jingying  (没克隆时的预置音色 · 默认男声-精英)
//   MINIMAX_MODEL=speech-02-hd         (默认 speech-02-hd 高保真)
//   MINIMAX_SPEED=1.0                  (语速 0.5-2.0)
//   MINIMAX_EMOTION=neutral            (情绪)
//
// 申请: https://platform.minimaxi.com → 控制台 → API 密钥 / Group ID
// 文档: https://platform.minimaxi.com/document/T2A%20V2

const API_BASE = 'https://api.minimaxi.com';

export class MinimaxAPIError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly body?: string,
  ) {
    super(message);
    this.name = 'MinimaxAPIError';
  }
}

function getApiKey(): string {
  const key = process.env.MINIMAX_API_KEY;
  if (!key || key.length < 10 || key === 'mxa_your_api_key_here') {
    throw new MinimaxAPIError(
      'MINIMAX_API_KEY 未配置 · 去 .env 加 MINIMAX_API_KEY(sk-api- 前缀),然后重启 dev',
    );
  }
  return key;
}

function getGroupId(): string {
  const id = process.env.MINIMAX_GROUP_ID;
  if (!id) {
    throw new MinimaxAPIError(
      'MINIMAX_GROUP_ID 未配置 · 国内 Minimax API 必须带 GroupId(从 platform.minimaxi.com 后台拿)',
    );
  }
  return id;
}

export interface UploadVoiceResult {
  fileId: string;
}

export interface CloneVoiceResult {
  voiceId: string;
  previewAudio?: string;
}

export interface TTSResult {
  audioBase64: string;
  durationMs: number;
}

/**
 * 上传声音样本 · 国内 minimaxi.com 域名
 * 文件 10s-5min, ≤ 20MB
 */
export async function uploadVoiceSample(
  audioBuffer: Buffer,
  mimeType = 'audio/mp3',
  filename = 'sample.mp3',
): Promise<UploadVoiceResult> {
  const apiKey = getApiKey();
  const groupId = getGroupId();

  const form = new FormData();
  form.append('purpose', 'voice_clone');
  form.append(
    'file',
    new Blob([audioBuffer as unknown as ArrayBuffer], { type: mimeType }),
    filename,
  );

  const url = `${API_BASE}/v1/files/upload?GroupId=${encodeURIComponent(groupId)}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60_000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: ctrl.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      throw new MinimaxAPIError('Minimax 上传超时(> 60s)');
    }
    throw new MinimaxAPIError(`Minimax 网络错误: ${(e as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new MinimaxAPIError(
      `Minimax 上传失败 HTTP ${res.status}: ${body.slice(0, 200)}`,
      res.status,
      body,
    );
  }
  const json = (await res.json()) as {
    file?: { file_id?: number | string };
    base_resp?: { status_code?: number; status_msg?: string };
  };
  if (json.base_resp && json.base_resp.status_code !== 0) {
    throw new MinimaxAPIError(
      `Minimax 上传错误: ${json.base_resp.status_msg}`,
      json.base_resp.status_code,
    );
  }
  const fileId = json.file?.file_id;
  if (!fileId) {
    throw new MinimaxAPIError(
      `Minimax 上传无 file_id: ${JSON.stringify(json).slice(0, 200)}`,
    );
  }
  return { fileId: String(fileId) };
}

/**
 * 用 file_id 克隆声音 → voice_id
 */
export async function cloneVoice(input: {
  fileId: string;
  voiceId: string;
  previewText?: string;
}): Promise<CloneVoiceResult> {
  const apiKey = getApiKey();
  const groupId = getGroupId();

  const body: Record<string, unknown> = {
    file_id: input.fileId,
    voice_id: input.voiceId,
    need_noise_reduction: true,
    need_volume_normalize: true,
  };
  if (input.previewText) {
    body.text = input.previewText;
    body.model = 'speech-02-hd';
  }

  const url = `${API_BASE}/v1/voice_clone?GroupId=${encodeURIComponent(groupId)}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60_000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      throw new MinimaxAPIError('Minimax 克隆超时(> 60s)');
    }
    throw new MinimaxAPIError(`Minimax 网络错误: ${(e as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new MinimaxAPIError(
      `Minimax 克隆失败 HTTP ${res.status}: ${t.slice(0, 200)}`,
      res.status,
      t,
    );
  }
  const json = (await res.json()) as {
    voice_id?: string;
    demo_audio?: string;
    base_resp?: { status_code?: number; status_msg?: string };
  };
  if (json.base_resp && json.base_resp.status_code !== 0) {
    throw new MinimaxAPIError(
      `Minimax 克隆错误: ${json.base_resp.status_msg}`,
      json.base_resp.status_code,
    );
  }
  return {
    voiceId: json.voice_id ?? input.voiceId,
    previewAudio: json.demo_audio,
  };
}

/**
 * TTS · 用 voice_id 或 env 默认音色把 text 合成 mp3
 *
 * voiceId 可传:
 *   - 空 / undefined → fallback 用 env MINIMAX_VOICE_ID (默认 male-qn-jingying 男声-精英)
 *   - 'male-qn-jingying' 这种预置音色 ID
 *   - 'xhs-xxx' 这种克隆音色 ID
 */
export async function textToSpeech(input: {
  text: string;
  voiceId?: string | null;
  model?: string;
  speed?: number;
  pitch?: number;
  emotion?: string;
}): Promise<TTSResult> {
  const apiKey = getApiKey();
  const groupId = getGroupId();

  if (input.text.length === 0 || input.text.length > 5000) {
    throw new MinimaxAPIError(
      `Minimax TTS text 长度需在 1-5000 字之间(当前 ${input.text.length})`,
    );
  }

  // voice 优先级:input.voiceId > env MINIMAX_VOICE_ID > 默认 male-qn-jingying
  const voiceId =
    input.voiceId || process.env.MINIMAX_VOICE_ID || 'male-qn-jingying';
  const model = input.model || process.env.MINIMAX_MODEL || 'speech-02-hd';
  const speed = input.speed ?? Number(process.env.MINIMAX_SPEED ?? '1.0');
  const pitch = input.pitch ?? Number(process.env.MINIMAX_PITCH ?? '0');
  const emotion = input.emotion || process.env.MINIMAX_EMOTION || 'neutral';

  const body = {
    model,
    text: input.text,
    stream: false,
    voice_setting: {
      voice_id: voiceId,
      speed,
      vol: 1.0,
      pitch,
      emotion,
    },
    audio_setting: {
      sample_rate: 32000,
      bitrate: 128000,
      format: 'mp3',
      channel: 1,
    },
  };

  const url = `${API_BASE}/v1/t2a_v2?GroupId=${encodeURIComponent(groupId)}`;

  const ctrl = new AbortController();
  // TTS 长 text 可能 30s+,留 2 分钟
  const timer = setTimeout(() => ctrl.abort(), 120_000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      throw new MinimaxAPIError('Minimax TTS 超时(> 120s)');
    }
    throw new MinimaxAPIError(`Minimax 网络错误: ${(e as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new MinimaxAPIError(
      `Minimax TTS 失败 HTTP ${res.status}: ${t.slice(0, 200)}`,
      res.status,
      t,
    );
  }
  const json = (await res.json()) as {
    data?: { audio?: string; status?: number };
    extra_info?: { audio_length?: number; audio_size?: number };
    base_resp?: { status_code?: number; status_msg?: string };
  };
  if (json.base_resp && json.base_resp.status_code !== 0) {
    throw new MinimaxAPIError(
      `Minimax TTS 错误: ${json.base_resp.status_msg}`,
      json.base_resp.status_code,
    );
  }
  const audioHex = json.data?.audio;
  if (!audioHex) {
    throw new MinimaxAPIError(
      `Minimax TTS 无音频数据: ${JSON.stringify(json).slice(0, 200)}`,
    );
  }

  // Minimax 返回的是 hex 编码,转 base64
  const audioBuffer = Buffer.from(audioHex, 'hex');
  const audioBase64 = audioBuffer.toString('base64');
  const durationMs = json.extra_info?.audio_length ?? 0;

  return { audioBase64, durationMs };
}
