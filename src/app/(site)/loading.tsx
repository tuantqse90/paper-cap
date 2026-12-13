export default function Loading() {
  const line = 'clamp(40px, 9vw, 240px)';
  return (
    <div aria-busy="true" aria-label="Loading" style={{ padding: 'clamp(28px, 3.4vw, 72px) 0', display: 'flex', flexDirection: 'column', gap: 'clamp(20px, 2vw, 40px)' }}>
      <div className="skel" style={{ height: line, width: '84%' }} />
      <div className="skel" style={{ height: line }} />
      <div className="skel" style={{ height: 'clamp(56px, 8vh, 128px)' }} />
      <div className="skel" style={{ height: '46vh' }} />
    </div>
  );
}
