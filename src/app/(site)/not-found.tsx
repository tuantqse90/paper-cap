import Link from 'next/link';
export default function NotFound() {
  return (
    <div style={{ padding: '96px 0', display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'flex-start' }}>
      <h1 className="title">Nothing here</h1>
      <Link className="btn hot" href="/">
        All tokens
      </Link>
    </div>
  );
}
