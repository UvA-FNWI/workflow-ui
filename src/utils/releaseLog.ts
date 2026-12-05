const RELEASE_LOG_LINE = /^(?:(\d+)?\.(\d+))\s*[—–-]\s*(.*)$/u;

export type ReleaseLogEntry = {
    versionLabel: string;
    note: string | null;
};

/** Newest release lines appear first in DocumentReleaseLog. */
export function parseReleaseLogEntries(log: string | null | undefined): ReleaseLogEntry[] {
    if (!log?.trim()) return [];

    const rows: ReleaseLogEntry[] = [];
    for (const line of log.split(/\r?\n/u)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const match = RELEASE_LOG_LINE.exec(trimmed);
        if (!match) continue;
        const note = match[3]?.trim() ?? "";
        const major = match[1] ?? "1";
        rows.push({
            versionLabel: `${major}.${match[2]}`,
            note: note.length > 0 ? note : null,
        });
    }
    return rows;
}

/** Map chronological release index to log note (bottom-up pairing, matches PDF export). */
export function resolveReleaseLogNote(
    entries: ReleaseLogEntry[],
    releaseIndex: number,
    versionLabel?: string,
): string | null {
    if (versionLabel) {
        const byLabel = entries.find((entry) => entry.versionLabel === versionLabel)?.note;
        if (byLabel) return byLabel;
    }
    if (entries.length === 0) return null;
    const fromOldest = entries.length - 1 - releaseIndex;
    if (fromOldest < 0 || fromOldest >= entries.length) return null;
    return entries[fromOldest].note;
}
