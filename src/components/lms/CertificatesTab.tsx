import { useCertificates } from "@/hooks/useLMS";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { Award, Download } from "lucide-react";
import { TableSkeleton } from "@/components/shared/skeletons";
import type { CourseCertificate } from "@/services/lmsService";

export default function CertificatesTab() {
  const { data, isLoading } = useCertificates();

  const handleDownload = (cert: CourseCertificate) => {
    const html = `
      <!DOCTYPE html>
      <html><head><style>
        body { font-family: Georgia, serif; text-align: center; padding: 60px; background: linear-gradient(135deg, hsl(215 90% 50%) 0%, hsl(265 60% 50%) 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .cert { background: white; padding: 60px 80px; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); max-width: 700px; border: 3px solid #d4af37; }
        h1 { color: hsl(222 47% 11%); font-size: 32px; margin-bottom: 8px; }
        .subtitle { color: hsl(220 9% 46%); font-size: 14px; text-transform: uppercase; letter-spacing: 3px; }
        .name { font-size: 28px; color: hsl(222 47% 11%); margin: 30px 0; border-bottom: 2px solid #d4af37; display: inline-block; padding-bottom: 4px; }
        .course { font-size: 18px; color: hsl(220 9% 46%); margin: 20px 0; }
        .meta { font-size: 12px; color: hsl(220 9% 46%); margin-top: 40px; }
        .badge { display: inline-block; background: #d4af37; color: white; padding: 4px 16px; border-radius: 20px; font-size: 11px; margin-top: 16px; }
      </style></head><body>
        <div class="cert">
          <div class="subtitle">Certificate of Completion</div>
          <h1>🏆 HRFlow LMS</h1>
          <p>This is to certify that</p>
          <div class="name">${cert.employees?.name || "Employee"}</div>
          <p class="course">has successfully completed the course</p>
          <p style="font-size: 22px; font-weight: bold;">"${cert.courses?.title || "Course"}"</p>
          <div class="badge">Certificate #${cert.certificate_number}</div>
          <p class="meta">Issued on ${new Date(cert.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
      </body></html>
    `;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Certificate-${cert.certificate_number}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: Column<CourseCertificate>[] = [
    {
      key: "certificate_number",
      header: "Certificate #",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-warning" />
          <span className="font-mono text-sm">{row.certificate_number}</span>
        </div>
      ),
    },
    {
      key: "course",
      header: "Course",
      render: (row) => <span className="font-medium">{row.courses?.title || "—"}</span>,
    },
    {
      key: "employee",
      header: "Employee",
      render: (row) => row.employees?.name || "—",
    },
    {
      key: "skill",
      header: "Skill",
      render: (row) => <Badge variant="outline">{row.courses?.skill_category?.replace("_", " ") || "—"}</Badge>,
    },
    {
      key: "issued_at",
      header: "Issued",
      render: (row) => new Date(row.issued_at).toLocaleDateString(),
    },
    {
      key: "download",
      header: "Download",
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => handleDownload(row)}>
          <Download className="w-3.5 h-3.5 mr-1" /> Download
        </Button>
      ),
    },
  ];

  if (isLoading) return <TableSkeleton />;

  return (
    <div>
      {data?.data.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Award className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No certificates earned yet</p>
        </div>
      ) : (
        <DataTable columns={columns} data={data?.data || []} keyExtractor={(r) => r.id} />
      )}
    </div>
  );
}
