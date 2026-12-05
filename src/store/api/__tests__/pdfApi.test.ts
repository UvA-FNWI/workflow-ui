import {describe, expect, it} from "vitest";

import {filenameFromContentDisposition} from "~/store/api/pdfApi";

describe("filenameFromContentDisposition", () => {
    it("parses quoted filename", () => {
        expect(filenameFromContentDisposition('attachment; filename="My Thesis.pdf"')).toBe(
            "My Thesis.pdf",
        );
    });

    it("parses UTF-8 filename", () => {
        expect(
            filenameFromContentDisposition("attachment; filename*=UTF-8''Thesis%20%281%29.pdf"),
        ).toBe("Thesis (1).pdf");
    });

    it("returns null when header missing", () => {
        expect(filenameFromContentDisposition(null)).toBeNull();
    });
});
