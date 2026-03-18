import { useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileDown, Loader2 } from "lucide-react";
import { generateSystemDocx } from "@/utils/generateSystemDocx";

export default function SettingsPage() {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadDocs = async () => {
    setDownloading(true);
    try {
      await generateSystemDocx();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="System configuration and preferences" />

      <Tabs defaultValue="general">
        <TabsList className="mb-6">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="documentation">Documentation</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <div className="stat-card max-w-2xl space-y-6">
            <h3 className="font-semibold">Company Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Company Name</Label><Input defaultValue="HRFlow Inc." /></div>
              <div className="space-y-2"><Label>Admin Email</Label><Input defaultValue="admin@hrflow.com" /></div>
              <div className="space-y-2"><Label>Phone</Label><Input defaultValue="+1 555-0100" /></div>
              <div className="space-y-2"><Label>Address</Label><Input defaultValue="100 Tech Park, San Francisco, CA" /></div>
            </div>
            <Button>Save Changes</Button>
          </div>
        </TabsContent>

        <TabsContent value="security">
          <div className="stat-card max-w-2xl space-y-6">
            <h3 className="font-semibold">Security Settings</h3>
            <div className="space-y-4">
              {[
                { label: "Two-Factor Authentication", desc: "Require 2FA for all admin accounts", checked: true },
                { label: "Password Expiry", desc: "Force password reset every 90 days", checked: false },
                { label: "Session Timeout", desc: "Auto-logout after 30 minutes of inactivity", checked: true },
                { label: "Audit Logging", desc: "Log all user actions for security review", checked: true },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch defaultChecked={item.checked} />
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="stat-card max-w-2xl space-y-6">
            <h3 className="font-semibold">Notification Preferences</h3>
            <div className="space-y-4">
              {[
                { label: "Leave Approvals", desc: "Notify when leave requests need approval", checked: true },
                { label: "Payroll Processing", desc: "Notify when payroll is processed", checked: true },
                { label: "Task Assignments", desc: "Notify when tasks are assigned", checked: true },
                { label: "Document Uploads", desc: "Notify when documents are uploaded", checked: false },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch defaultChecked={item.checked} />
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="documentation">
          <div className="stat-card max-w-2xl space-y-6">
            <h3 className="font-semibold">System Documentation</h3>
            <p className="text-sm text-muted-foreground">
              Download a comprehensive DOCX document covering all system modules, workflows, automations, integrations, and data flows.
            </p>
            <Button onClick={handleDownloadDocs} disabled={downloading}>
              {downloading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              {downloading ? "Generating..." : "Download System Documentation (.docx)"}
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
