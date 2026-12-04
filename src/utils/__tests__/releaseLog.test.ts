import {describe, expect, it} from "vitest";

import {parseReleaseLogEntries, resolveReleaseLogNote} from "~/utils/releaseLog.ts";

describe("releaseLog", () => {
    it("repairs legacy log lines missing the major digit", () => {
        const entries = parseReleaseLogEntries(".0 — Initial version");
        expect(entries).toHaveLength(1);
        expect(entries[0]?.versionLabel).toBe("1.0");
        expect(entries[0]?.note).toBe("Initial version");
    });

    it("pairs oldest release with bottom log line", () => {
        const entries = parseReleaseLogEntries("3.0 — Third\n2.0 — Second\n1.0 — Initial");
        expect(entries).toHaveLength(3);
        expect(resolveReleaseLogNote(entries, 0)).toBe("Initial");
        expect(resolveReleaseLogNote(entries, 2)).toBe("Third");
    });
});
