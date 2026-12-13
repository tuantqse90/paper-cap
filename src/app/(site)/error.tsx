'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div style={{ padding: '96px 0', display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'flex-start' }}>
      <h1 className="title">No data right now</h1>
      <button className="btn hot" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
