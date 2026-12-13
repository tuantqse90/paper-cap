export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Reading the wallet" style={{ padding: '64px 0', display: 'flex', flexDirection: 'column', gap: 36 }}>
      <div className="title">Reading the wallet</div>
      <div className="skel" style={{ height: 56 }} />
      <div className="skel" style={{ height: 440 }} />
    </div>
  );
}
