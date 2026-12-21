const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

function toDate(value: string | number | Date): Date | null {
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}

function shiftToShanghai(d: Date): Date {
    return new Date(d.getTime() + SHANGHAI_OFFSET_MS);
}

function pad2(n: number): string {
    return String(n).padStart(2, '0');
}

function parts(value: string | number | Date) {
    const d = toDate(value);
    if (!d) return null;
    const s = shiftToShanghai(d);
    return {
        year: s.getUTCFullYear(),
        month: s.getUTCMonth() + 1,
        day: s.getUTCDate(),
        hour: s.getUTCHours(),
        minute: s.getUTCMinutes(),
    };
}

/** YYYY-MM-DD HH:mm in Asia/Shanghai (fixed UTC+8, deterministic across server/client). */
export function formatDateTime(value: string | number | Date): string {
    const p = parts(value);
    if (!p) return '—';
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.minute)}`;
}

/** YYYY-MM-DD in Asia/Shanghai. */
export function formatDate(value: string | number | Date): string {
    const p = parts(value);
    if (!p) return '—';
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

/** MM/DD in Asia/Shanghai. */
export function formatShortDate(value: string | number | Date): string {
    const p = parts(value);
    if (!p) return '—';
    return `${pad2(p.month)}/${pad2(p.day)}`;
}

export function getShanghaiDayKey(value: string | number | Date): string {
    return formatDate(value);
}

/** UTC instant of 00:00 Asia/Shanghai for the day containing `value`. */
export function getShanghaiDayStart(value: string | number | Date): Date {
    const p = parts(value);
    if (!p) return new Date(0);
    return new Date(Date.UTC(p.year, p.month - 1, p.day) - SHANGHAI_OFFSET_MS);
}

/** Value for <input type="datetime-local">, expressed in Asia/Shanghai. */
export function toDateTimeLocalInput(value: string | number | Date): string {
    const p = parts(value);
    if (!p) return '';
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
}

/** Parse a datetime-local value as Asia/Shanghai and return an ISO timestamp. */
export function shanghaiLocalInputToIso(value: string): string {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
        return new Date(`${value}:00+08:00`).toISOString();
    }
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}
