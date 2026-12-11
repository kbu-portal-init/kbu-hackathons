"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ExportSubmissionButton({ teamId }: { teamId: string }) {
    return (
        <Button
            type="button"
            variant="outline"
            onClick={() => window.location.assign(`/api/management/teams/${teamId}/submission/pdf`)}
        >
            <Download className="size-4" />
            Export PDF
        </Button>
    );
}
