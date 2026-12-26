export function Footer() {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-elevated)',
        marginTop: 'auto',
      }}
    >
      <div
        className="font-mono-yaru"
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '1rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
        }}
      >
        <span>e-invitation — Platform undangan digital multi-acara yang praktis dan elegan.</span>
        <span>
          dev by:{' '}
          <a
            href="https://adi-muhamad.my.id"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: 'var(--color-primary)',
              fontWeight: 700,
              textDecoration: 'none',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.textDecoration = 'underline';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.textDecoration = 'none';
            }}
          >
            adi-muhamad.my.id
          </a>
        </span>
      </div>
    </footer>
  );
}
