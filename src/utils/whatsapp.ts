export const DEFAULT_WHATSAPP_MESSAGE = `Assalamu'alaikum Warahmatullahi Wabarakatuh.

Dengan hormat, kami mengundang [NAMA_TAMU] untuk menghadiri acara kami: [JUDUL_ACARA].

Silakan membuka undangan digital berikut untuk melihat informasi lengkap:

[LINK UNDANGAN]

Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu berkenan hadir.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.`;

export function buildWhatsappText(params: {
  template?: string;
  link: string;
  title?: string;
  guestName?: string;
}): string {
  const tpl = (params.template || '').trim() || DEFAULT_WHATSAPP_MESSAGE;
  const recipient = params.guestName?.trim() || 'Bapak/Ibu/Saudara/i';
  let text = tpl
    .replace(/\[LINK UNDANGAN\]/gi, params.link)
    .replace(/\[LINK\]/gi, params.link)
    .replace(/\[NAMA_TAMU\]/gi, recipient)
    .replace(/\[JUDUL_ACARA\]/gi, params.title || 'Acara Spesial');
  if (!text.includes(params.link)) {
    text = `${text}\n\n${params.link}`;
  }
  return text;
}

export function buildWhatsappShareUrl(text: string, phone?: string): string {
  const cleanPhone = (phone || '').replace(/[^\d+]/g, '').replace(/^0/, '62').replace(/^\+/, '');
  const encoded = encodeURIComponent(text);
  if (cleanPhone && cleanPhone.length >= 9) {
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
}

export function generateGuestCode(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export interface ParsedGuestRow {
  guestName: string;
  phone: string;
  note: string;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseGuestsCsv(csvText: string): ParsedGuestRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];
  const rows: ParsedGuestRow[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    if (i === 0 && /^(nama|name|guest|tamu)/i.test(cols[0] || '')) {
      continue;
    }
    const guestName = (cols[0] || '').slice(0, 120);
    if (!guestName) continue;
    rows.push({
      guestName,
      phone: (cols[1] || '').slice(0, 30),
      note: (cols[2] || '').slice(0, 200),
    });
  }
  return rows;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatDateId(dateStr?: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatTimestampId(val: unknown): string {
  if (!val) return '-';
  let date: Date | null = null;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    date = (val as { toDate: () => Date }).toDate();
  } else if (typeof val === 'string' || typeof val === 'number') {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
