import type { GuestAttendanceStatus, InvitationStatus } from '../types/invitation';

const INV_STATUS_MAP: Record<InvitationStatus, { label: string; bg: string; color: string; border: string }> = {
  draft: { label: 'Draft', bg: 'rgba(176, 176, 176, 0.14)', color: 'var(--text-secondary)', border: 'var(--border-subtle)' },
  published: { label: 'Published', bg: 'rgba(38, 162, 105, 0.16)', color: 'var(--accent-emerald)', border: 'rgba(38, 162, 105, 0.4)' },
  archived: { label: 'Archived', bg: 'rgba(245, 194, 17, 0.14)', color: 'var(--accent-amber)', border: 'rgba(245, 194, 17, 0.4)' },
  expired: { label: 'Expired', bg: 'rgba(224, 27, 36, 0.14)', color: 'var(--accent-danger)', border: 'rgba(224, 27, 36, 0.4)' },
};

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  const s = INV_STATUS_MAP[status] || INV_STATUS_MAP.draft;
  return (
    <span
      className="yaru-pill"
      style={{
        backgroundColor: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {s.label}
    </span>
  );
}

const RSVP_STATUS_MAP: Record<GuestAttendanceStatus, { label: string; bg: string; color: string }> = {
  pending: { label: 'Menunggu', bg: 'rgba(176, 176, 176, 0.14)', color: 'var(--text-muted)' },
  hadir: { label: 'Hadir', bg: 'rgba(38, 162, 105, 0.16)', color: 'var(--accent-emerald)' },
  tidak_hadir: { label: 'Tidak Hadir', bg: 'rgba(224, 27, 36, 0.16)', color: 'var(--accent-danger)' },
  belum_pasti: { label: 'Belum Pasti', bg: 'rgba(245, 194, 17, 0.16)', color: 'var(--accent-amber)' },
};

export function AttendanceBadge({ status }: { status: GuestAttendanceStatus }) {
  const s = RSVP_STATUS_MAP[status] || RSVP_STATUS_MAP.pending;
  return (
    <span
      className="yaru-pill"
      style={{
        backgroundColor: s.bg,
        color: s.color,
      }}
    >
      {s.label}
    </span>
  );
}
