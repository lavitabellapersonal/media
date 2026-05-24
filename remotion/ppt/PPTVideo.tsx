// 2026-05-19 v8 · PPT 风视频主 Composition
// 串接多 slide · 每 slide 用 Sequence 包,内部 Audio 是该 slide 的 narration mp3
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { PPTSlide } from './PPTSlide';
import type { PPTScript } from './types';
import { PPT_TEMPLATES, calcPPTDurationInFrames, DEFAULT_PPT_PROPS } from './types';

export type { PPTScript };
export { DEFAULT_PPT_PROPS, calcPPTDurationInFrames };

export const PPTVideo: React.FC<PPTScript> = (props) => {
  const { slides, template, primaryColor, accentColor, accountName, title } = props;
  const tpl = PPT_TEMPLATES[template] ?? PPT_TEMPLATES.minimal;
  const FPS = 30;

  // 跟现有 XhsVideo 一样用 cursor 累加帧数
  let cursor = 0;
  const slideSequences = slides.map((slide) => {
    const frames = Math.max(1, Math.round(slide.durationSec * FPS));
    const seq = { from: cursor, durationInFrames: frames, slide };
    cursor += frames;
    return seq;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: tpl.bg }}>
      {slideSequences.map((seq, i) => (
        <Sequence key={i} from={seq.from} durationInFrames={seq.durationInFrames}>
          {/* 配音 audio · 每 slide 一段 mp3(generateVoiceForVideo 可生成单段或分段) */}
          {seq.slide.audioSrc && (
            <Audio src={staticFile(seq.slide.audioSrc)} />
          )}
          <PPTSlide
            slide={seq.slide}
            index={i}
            total={slides.length}
            template={template}
            primaryColor={primaryColor || tpl.primary}
            accentColor={accentColor || tpl.accent}
            textColor={tpl.text}
            bgColor={tpl.bg}
            fontFamily={tpl.font}
            accountName={accountName}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
