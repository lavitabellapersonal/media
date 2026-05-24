'use client';

// 🎙️ 声音克隆 + TTS 试听 · 2026-05-16 v1 短视频升级
//
// 用户去 /settings/accounts → 这个 section:
//   1. 录音(浏览器 MediaRecorder API)或拖入 mp3/wav
//   2. 调 accounts.uploadVoiceSample → Minimax 拿 fileId
//   3. 调 accounts.cloneVoice → Minimax 出 voice_id 落库
//   4. 试听:accounts.testTTS({text})
//   5. 删除:accounts.deleteVoiceClone

import { useEffect, useRef, useState } from 'react';
import { trpc } from '@/lib/trpc';

export function VoiceCloneSection() {
  const utils = trpc.useUtils();

  const stateQ = trpc.accounts.getVoiceCloneState.useQuery(undefined, {
    refetchInterval: 30_000,
  });

  // === 录音状态机 ===
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedSec, setRecordedSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTsRef = useRef<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // === 上传 / 克隆 进度 ===
  const [step, setStep] = useState<'idle' | 'uploading' | 'cloning' | 'done'>('idle');
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [label, setLabel] = useState('');

  // === 试听 ===
  const [testText, setTestText] = useState('你好,今天和大家聊聊职场 AI 提效');
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);

  const uploadM = trpc.accounts.uploadVoiceSample.useMutation();
  const cloneM = trpc.accounts.cloneVoice.useMutation();
  const testM = trpc.accounts.testTTS.useMutation();
  const deleteM = trpc.accounts.deleteVoiceClone.useMutation({
    onSuccess: () => {
      void utils.accounts.getVoiceCloneState.invalidate();
      setStep('idle');
      setRecordedBlob(null);
      setRecordedSec(0);
    },
  });

  // 开始录音
  const startRecording = async () => {
    setErrMsg(null);
    setRecordedBlob(null);
    setRecordedSec(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      startTsRef.current = Date.now();
      setRecording(true);
      intervalRef.current = setInterval(() => {
        setRecordedSec(Math.floor((Date.now() - startTsRef.current) / 1000));
      }, 200);
    } catch (e) {
      setErrMsg(`录音失败: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  // 上传文件
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg(null);
    setRecordedBlob(file);
    setRecordedSec(0);
  };

  // 一键克隆(upload + clone)
  const doClone = async () => {
    if (!recordedBlob) {
      setErrMsg('先录音或上传一份样本');
      return;
    }
    if (!label.trim()) {
      setErrMsg('给这个声音起个标签(如「奇哥的声音」)');
      return;
    }
    setErrMsg(null);

    try {
      // base64
      setStep('uploading');
      const buf = await recordedBlob.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(buf).reduce((s, b) => s + String.fromCharCode(b), ''),
      );
      const mimeType = recordedBlob.type || 'audio/mp3';
      const filename = recordedBlob instanceof File ? recordedBlob.name : 'recording.webm';

      const uploadResult = await uploadM.mutateAsync({
        audioBase64: base64,
        mimeType,
        filename,
      });

      setStep('cloning');
      await cloneM.mutateAsync({
        fileId: uploadResult.fileId,
        label: label.trim(),
      });

      setStep('done');
      setRecordedBlob(null);
      void utils.accounts.getVoiceCloneState.invalidate();
    } catch (e) {
      const msg = (e as Error)?.message ?? String(e);
      setErrMsg(`克隆失败: ${msg}`);
      setStep('idle');
    }
  };

  // 试听
  const doTest = async () => {
    setPreviewAudioUrl(null);
    setErrMsg(null);
    try {
      const r = await testM.mutateAsync({ text: testText });
      setPreviewAudioUrl(r.audioDataUrl);
    } catch (e) {
      setErrMsg(`试听失败: ${(e as Error)?.message ?? String(e)}`);
    }
  };

  // 卸载时停录音
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && recording) {
        mediaRecorderRef.current.stop();
      }
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [recording]);

  const isProcessing = step === 'uploading' || step === 'cloning';
  const state = stateQ.data;

  return (
    <section
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
        padding: 16,
        marginTop: 16,
      }}
    >
      <h3
        style={{
          fontSize: 15,
          fontWeight: 700,
          margin: '0 0 10px',
          color: '#0f172a',
        }}
      >
        🎙️ 声音克隆 · Minimax TTS
      </h3>
      <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.7, margin: '0 0 14px' }}>
        录一段 30 秒-1 分钟的清晰普通话样本,系统调 Minimax 克隆你的声音 → 短视频自动用你的声音配音。
        <br />
        💡 建议安静环境 · 朗读一段日常对话或文章 · 别背"测试 1 2 3"那种空话
      </p>

      {/* === 已克隆状态 === */}
      {state?.hasClone && (
        <div
          style={{
            padding: 12,
            marginBottom: 14,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            borderRadius: 8,
            fontSize: 13,
            color: '#065f46',
            lineHeight: 1.7,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            ✓ 已克隆 · {state.label ?? '未命名'}
          </div>
          <div style={{ fontSize: 11, color: '#047857' }}>
            voice_id: <code>{state.voiceId}</code>
            <br />
            克隆于: {state.clonedAt ? new Date(state.clonedAt).toLocaleString('zh-CN') : '-'}
          </div>
        </div>
      )}

      {/* === 录音 / 上传 区(只在没克隆或主动重新克隆时显示) === */}
      {!state?.hasClone && (
        <div style={{ marginBottom: 14 }}>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            {!recording ? (
              <button
                onClick={startRecording}
                disabled={isProcessing || !!recordedBlob}
                style={{
                  padding: '10px 18px',
                  background: '#ef4444',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                🔴 开始录音
              </button>
            ) : (
              <button
                onClick={stopRecording}
                style={{
                  padding: '10px 18px',
                  background: '#0f172a',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                ⏹ 停止录音
              </button>
            )}
            {recording && (
              <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>
                ● 录音中… {recordedSec}s
              </span>
            )}
            <span style={{ color: '#94a3b8', fontSize: 12 }}>或</span>
            <label
              style={{
                padding: '8px 14px',
                background: '#fff',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                fontSize: 13,
                cursor: 'pointer',
                display: 'inline-block',
              }}
            >
              📁 上传 mp3/wav
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {/* 试听已录 */}
          {recordedBlob && (
            <div style={{ marginBottom: 10 }}>
              <audio
                controls
                src={URL.createObjectURL(recordedBlob)}
                style={{ width: '100%', maxWidth: 480 }}
              />
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                样本: {(recordedBlob.size / 1024).toFixed(0)} KB · 类型 {recordedBlob.type}
              </div>
            </div>
          )}

          {/* 标签 + 克隆按钮 */}
          {recordedBlob && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="标签 · 例「奇哥的声音」"
                disabled={isProcessing}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  fontSize: 13,
                  fontFamily: 'inherit',
                }}
              />
              <button
                onClick={doClone}
                disabled={isProcessing || !label.trim()}
                style={{
                  padding: '8px 16px',
                  background: isProcessing ? '#94a3b8' : '#0f172a',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: isProcessing ? 'wait' : 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {step === 'uploading'
                  ? '⏳ 上传中…'
                  : step === 'cloning'
                    ? '🧬 克隆中(5-15s)…'
                    : '🚀 开始克隆'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* === 试听区(只在已克隆时显示) === */}
      {state?.hasClone && (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
          }}
        >
          <div style={{ fontSize: 12, color: '#475569', marginBottom: 6, fontWeight: 600 }}>
            🔊 试听克隆音
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="text"
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              maxLength={200}
              placeholder="输入测试文本 · 2-200 字"
              style={{
                flex: 1,
                padding: '8px 12px',
                border: '1px solid #cbd5e1',
                borderRadius: 6,
                fontSize: 13,
                fontFamily: 'inherit',
              }}
            />
            <button
              onClick={doTest}
              disabled={testM.isPending || testText.length < 2}
              style={{
                padding: '8px 14px',
                background: testM.isPending ? '#94a3b8' : '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: testM.isPending ? 'wait' : 'pointer',
              }}
            >
              {testM.isPending ? '⏳ 生成中(3-8s)…' : '▶ 试听'}
            </button>
          </div>
          {previewAudioUrl && (
            <div style={{ marginTop: 10 }}>
              <audio
                controls
                src={previewAudioUrl}
                style={{ width: '100%' }}
                autoPlay
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              onClick={() => deleteM.mutate()}
              disabled={deleteM.isPending}
              style={{
                padding: '6px 12px',
                background: '#fff',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                borderRadius: 6,
                fontSize: 11,
                cursor: deleteM.isPending ? 'wait' : 'pointer',
              }}
            >
              🗑 删除克隆(重新录)
            </button>
          </div>
        </div>
      )}

      {/* === 错误显示 === */}
      {errMsg && (
        <div
          style={{
            marginTop: 10,
            padding: 8,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 6,
            fontSize: 12,
            color: '#b91c1c',
          }}
        >
          ❌ {errMsg}
        </div>
      )}

      <div
        style={{
          marginTop: 12,
          fontSize: 11,
          color: '#94a3b8',
          lineHeight: 1.7,
        }}
      >
        💡 隐私说明:声音样本会上传到 Minimax 服务器,用于克隆 voice_id。
        Minimax 那边保留 voice_id 数据,本系统只存 voice_id 引用。
        删除克隆只清本地记录 · Minimax 那边的 voice_id 不会主动删除。
      </div>
    </section>
  );
}
