// 2026-05-19 v8 · PPT 5 种 diagram 组件库
// 设计思路:每种 diagram 由「外层 container + 内部多元素 stagger 入场」组成
// 入场动画:首帧整体淡入(15 帧) + 内部元素 spring stagger(每个延迟 i*9 帧 ≈ 0.3s)
import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type {
  Diagram,
  FlowStep,
  MatrixAxis,
  MatrixYAxis,
  MatrixQuadrant,
  PyramidLayer,
  FunnelStage,
} from '../types';

interface DiagramProps {
  diagram: Diagram;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  staggerDelayFrames?: number;  // 默认 9 (~ 0.3s @30fps)
}

export const DiagramRenderer: React.FC<DiagramProps> = (props) => {
  const { diagram } = props;
  switch (diagram.type) {
    case 'flow':
      return <FlowDiagram {...props} diagram={diagram} />;
    case 'matrix':
      return <MatrixDiagram {...props} diagram={diagram} />;
    case 'pyramid':
      return <PyramidDiagram {...props} diagram={diagram} />;
    case 'funnel':
      return <FunnelDiagram {...props} diagram={diagram} />;
    case 'callout':
      return <CalloutDiagram {...props} diagram={diagram} />;
  }
};

// =========================================================================
// FlowDiagram · 流程图(N 个 box + 箭头串) · 横向/纵向
// =========================================================================
const FlowDiagram: React.FC<DiagramProps & { diagram: Extract<Diagram, { type: 'flow' }> }> = ({
  diagram,
  primaryColor,
  accentColor,
  textColor,
  staggerDelayFrames = 9,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isHorizontal = diagram.direction === 'horizontal';
  const steps = diagram.steps;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isHorizontal ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 40,
        width: '100%',
        height: '100%',
      }}
    >
      {steps.map((step, i) => {
        const delay = i * staggerDelayFrames;
        const enter = spring({ frame: frame - delay, fps, config: { damping: 14 } });
        const arrowDelay = delay + 15;
        const arrowProgress = interpolate(
          frame,
          [arrowDelay, arrowDelay + 12],
          [0, 1],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );

        return (
          <React.Fragment key={i}>
            <StepBox
              step={step}
              enter={enter}
              primaryColor={step.color ?? primaryColor}
              accentColor={accentColor}
              textColor={textColor}
            />
            {i < steps.length - 1 && (
              <ArrowConnector
                horizontal={isHorizontal}
                progress={arrowProgress}
                color={primaryColor}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const StepBox: React.FC<{
  step: FlowStep;
  enter: number;
  primaryColor: string;
  accentColor: string;
  textColor: string;
}> = ({ step, enter, primaryColor, textColor }) => {
  return (
    <div
      style={{
        opacity: enter,
        transform: `scale(${enter})`,
        background: 'white',
        border: `4px solid ${primaryColor}`,
        borderRadius: 24,
        padding: '32px 40px',
        minWidth: 180,
        textAlign: 'center',
        boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
      }}
    >
      {step.icon && <div style={{ fontSize: 64, marginBottom: 8 }}>{step.icon}</div>}
      <div style={{ fontSize: 48, fontWeight: 800, color: textColor }}>{step.label}</div>
      {step.sublabel && (
        <div style={{ fontSize: 24, color: '#6B7280', marginTop: 8 }}>{step.sublabel}</div>
      )}
    </div>
  );
};

const ArrowConnector: React.FC<{ horizontal: boolean; progress: number; color: string }> = ({
  horizontal,
  progress,
  color,
}) => {
  if (horizontal) {
    const len = 80;
    return (
      <svg width={len} height={20} viewBox={`0 0 ${len} 20`}>
        <defs>
          <marker id="arrowhead" markerWidth={10} markerHeight={10} refX={9} refY={3} orient="auto">
            <polygon points="0 0, 10 3, 0 6" fill={color} />
          </marker>
        </defs>
        <line
          x1={0}
          y1={10}
          x2={len * progress}
          y2={10}
          stroke={color}
          strokeWidth={6}
          markerEnd={progress > 0.95 ? 'url(#arrowhead)' : undefined}
        />
      </svg>
    );
  }
  const len = 60;
  return (
    <svg width={20} height={len} viewBox={`0 0 20 ${len}`}>
      <defs>
        <marker id="arrowhead-v" markerWidth={10} markerHeight={10} refX={5} refY={9} orient="auto">
          <polygon points="0 0, 10 0, 5 10" fill={color} />
        </marker>
      </defs>
      <line
        x1={10}
        y1={0}
        x2={10}
        y2={len * progress}
        stroke={color}
        strokeWidth={6}
        markerEnd={progress > 0.95 ? 'url(#arrowhead-v)' : undefined}
      />
    </svg>
  );
};

// =========================================================================
// MatrixDiagram · 2×2 象限
// =========================================================================
const MatrixDiagram: React.FC<DiagramProps & { diagram: Extract<Diagram, { type: 'matrix' }> }> = ({
  diagram,
  primaryColor,
  accentColor,
  textColor,
  staggerDelayFrames = 12,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // 先画轴线 · 然后 4 个象限按顺时针(TR / BR / BL / TL)依次出
  const axisProgress = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: 'clamp' });
  const orderToFrame = [15, 24, 33, 42]; // TL/TR/BR/BL 起始帧
  const quadrantOrder = [0, 1, 2, 3]; // 跟 quadrants[] 对应

  const quads = diagram.quadrants.slice(0, 4);

  const W = 720;
  const H = 720;

  return (
    <div style={{ position: 'relative', width: W, height: H, margin: '0 auto' }}>
      {/* 轴线(横+竖) */}
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <line
          x1={W / 2}
          y1={0}
          x2={W / 2}
          y2={H * axisProgress}
          stroke={primaryColor}
          strokeWidth={4}
        />
        <line
          x1={0}
          y1={H / 2}
          x2={W * axisProgress}
          y2={H / 2}
          stroke={primaryColor}
          strokeWidth={4}
        />
      </svg>
      {/* 轴标 */}
      <AxisLabel pos="top" text={diagram.yAxis.top} color={primaryColor} />
      <AxisLabel pos="bottom" text={diagram.yAxis.bottom} color={primaryColor} />
      <AxisLabel pos="left" text={diagram.xAxis.left} color={primaryColor} />
      <AxisLabel pos="right" text={diagram.xAxis.right} color={primaryColor} />

      {/* 4 象限内容 · 顺时针出 */}
      {quads.map((q, idx) => {
        const order = quadrantOrder[idx];
        const startFrame = orderToFrame[order];
        const enter = spring({
          frame: frame - startFrame,
          fps,
          config: { damping: 14 },
        });
        const pos = quadrantPos(idx, W, H);
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              top: pos.top,
              left: pos.left,
              width: W / 2 - 20,
              height: H / 2 - 20,
              padding: 16,
              opacity: enter,
              transform: `scale(${enter})`,
              transformOrigin: 'center',
            }}
          >
            <div style={{ fontSize: 36, fontWeight: 800, color: accentColor, marginBottom: 12 }}>
              {q.label}
            </div>
            {q.items.slice(0, 4).map((it, j) => (
              <div key={j} style={{ fontSize: 24, color: textColor, lineHeight: 1.4 }}>
                • {it}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};

function quadrantPos(idx: number, W: number, H: number) {
  // 0 = TL · 1 = TR · 2 = BR · 3 = BL
  if (idx === 0) return { top: 10, left: 10 };
  if (idx === 1) return { top: 10, left: W / 2 + 10 };
  if (idx === 2) return { top: H / 2 + 10, left: W / 2 + 10 };
  return { top: H / 2 + 10, left: 10 };
}

const AxisLabel: React.FC<{ pos: 'top' | 'bottom' | 'left' | 'right'; text: string; color: string }> = ({
  pos,
  text,
  color,
}) => {
  const style: React.CSSProperties = {
    position: 'absolute',
    fontSize: 28,
    fontWeight: 700,
    color,
  };
  if (pos === 'top') { style.top = -40; style.left = '50%'; style.transform = 'translateX(-50%)'; }
  if (pos === 'bottom') { style.bottom = -40; style.left = '50%'; style.transform = 'translateX(-50%)'; }
  if (pos === 'left') { style.left = -100; style.top = '50%'; style.transform = 'translateY(-50%)'; }
  if (pos === 'right') { style.right = -100; style.top = '50%'; style.transform = 'translateY(-50%)'; }
  return <div style={style}>{text}</div>;
};

// =========================================================================
// PyramidDiagram · 金字塔 · 从底/顶逐层 spring
// =========================================================================
const PyramidDiagram: React.FC<DiagramProps & { diagram: Extract<Diagram, { type: 'pyramid' }> }> = ({
  diagram,
  primaryColor,
  accentColor,
  textColor,
  staggerDelayFrames = 12,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const layers = diagram.bottomToTop ? [...diagram.layers].reverse() : diagram.layers;
  const N = layers.length;
  const baseW = 720;
  const layerH = 100;

  return (
    <div style={{ position: 'relative', width: baseW, height: layerH * N, margin: '0 auto' }}>
      {layers.map((layer, i) => {
        const delay = i * staggerDelayFrames;
        const enter = spring({ frame: frame - delay, fps, config: { damping: 14 } });
        // 金字塔形状:第 i 层宽度
        const w = baseW * ((N - i) / N);
        const x = (baseW - w) / 2;
        const y = layerH * i;
        const bg = layer.color ?? (i === 0 ? accentColor : primaryColor);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: y,
              left: x,
              width: w,
              height: layerH - 8,
              background: bg,
              opacity: enter,
              transform: `scale(${enter})`,
              transformOrigin: 'center',
              borderRadius: 8,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
            }}
          >
            <div style={{ fontSize: 36, fontWeight: 800 }}>{layer.label}</div>
            {layer.sublabel && (
              <div style={{ fontSize: 20, opacity: 0.85, marginTop: 4 }}>{layer.sublabel}</div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// =========================================================================
// FunnelDiagram · 漏斗 · 倒梯形堆叠 · 从上到下逐层"漏下来"
// =========================================================================
const FunnelDiagram: React.FC<DiagramProps & { diagram: Extract<Diagram, { type: 'funnel' }> }> = ({
  diagram,
  primaryColor,
  accentColor,
  staggerDelayFrames = 14,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stages = diagram.stages;
  const N = stages.length;
  const W = 720;
  const layerH = 90;

  return (
    <div style={{ position: 'relative', width: W, height: layerH * N, margin: '0 auto' }}>
      {stages.map((stage, i) => {
        const delay = i * staggerDelayFrames;
        const enter = spring({ frame: frame - delay, fps, config: { damping: 14 } });
        const slideIn = interpolate(frame - delay, [0, 15], [-100, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        // 漏斗收窄:第 i 层宽度
        const topW = W * (1 - i / (N + 1));
        const bottomW = W * (1 - (i + 1) / (N + 1));
        const x = (W - topW) / 2;
        const y = layerH * i + slideIn;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: y,
              left: x,
              opacity: enter,
            }}
          >
            <svg width={topW} height={layerH} viewBox={`0 0 ${topW} ${layerH}`}>
              <polygon
                points={`0,0 ${topW},0 ${(topW + bottomW) / 2},${layerH} ${(topW - bottomW) / 2},${layerH}`}
                fill={primaryColor}
                opacity={0.85 - i * 0.1}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: topW,
                height: layerH,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 32px',
                color: 'white',
                fontWeight: 800,
              }}
            >
              <span style={{ fontSize: 32 }}>{stage.label}</span>
              <span style={{ fontSize: 40, color: accentColor }}>{stage.value}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// =========================================================================
// CalloutDiagram · 大数字突出 + count-up
// =========================================================================
const CalloutDiagram: React.FC<DiagramProps & { diagram: Extract<Diagram, { type: 'callout' }> }> = ({
  diagram,
  accentColor,
  textColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // count-up · 0 -> diagram.number 在前 30 帧
  const targetNum = parseFloat(diagram.number.replace(/[^\d.-]/g, '')) || 0;
  const isInt = !diagram.number.includes('.');
  const currentNum = interpolate(frame, [0, 30], [0, targetNum], { extrapolateRight: 'clamp' });
  const display = isInt ? Math.floor(currentNum).toString() : currentNum.toFixed(1);
  const unitOpacity = interpolate(frame, [30, 36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const subtitleEnter = spring({ frame: frame - 36, fps, config: { damping: 14 } });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        gap: 32,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
        <span style={{ fontSize: 280, fontWeight: 900, color: accentColor, lineHeight: 1 }}>
          {display}
        </span>
        {diagram.unit && (
          <span style={{ fontSize: 96, fontWeight: 700, color: accentColor, opacity: unitOpacity }}>
            {diagram.unit}
          </span>
        )}
      </div>
      {diagram.subtitle && (
        <div
          style={{
            fontSize: 56,
            fontWeight: 700,
            color: textColor,
            opacity: subtitleEnter,
            transform: `translateY(${(1 - subtitleEnter) * 30}px)`,
            textAlign: 'center',
          }}
        >
          {diagram.subtitle}
        </div>
      )}
    </div>
  );
};
