'use client';

/** iPhone 14 样式外壳：375×812 viewport，中间 content 可滚 */
export function PhoneFrame({ children, showStatusBar = true }: { children: React.ReactNode; showStatusBar?: boolean }) {
  return (
    <div style={phoneShell}>
      {showStatusBar && (
        <div style={statusBar}>
          <span style={{ fontWeight: 700, fontSize: 14 }}>9:41</span>
          <span style={{ fontSize: 12 }}>📶 📡 🔋</span>
        </div>
      )}
      <div style={phoneContent}>{children}</div>
    </div>
  );
}

const phoneShell: React.CSSProperties = {
  width: 375,
  height: 812,
  border: '10px solid #0f172a',
  borderRadius: 40,
  background: '#fff',
  boxShadow: '0 40px 80px -20px rgba(0,0,0,0.25)',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  flexShrink: 0,
  position: 'relative',
};

const statusBar: React.CSSProperties = {
  height: 30,
  padding: '4px 24px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  background: '#fff',
  borderBottom: '1px solid #f1f5f9',
  fontSize: 12,
  flexShrink: 0,
};

const phoneContent: React.CSSProperties = {
  flex: 1,
  overflowY: 'auto',
  overflowX: 'hidden',
};
