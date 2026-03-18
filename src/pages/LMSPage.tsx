import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PageHeader from "@/components/shared/PageHeader";
import LMSDashboardView from "@/components/lms/LMSDashboardView";
import CourseLibrary from "@/components/lms/CourseLibrary";
import CourseDetailView from "@/components/lms/CourseDetailView";
import AssignmentsTab from "@/components/lms/AssignmentsTab";
import CertificatesTab from "@/components/lms/CertificatesTab";
import SkillsTab from "@/components/lms/SkillsTab";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";

export default function LMSPage() {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Management"
        subtitle="Browse courses, track progress, and earn certifications"
      />

      {selectedCourseId ? (
        <CourseDetailView courseId={selectedCourseId} onBack={() => setSelectedCourseId(null)} />
      ) : (
        <Tabs defaultValue="dashboard">
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="courses">Course Library</TabsTrigger>
            <TabsTrigger value="assignments">My Training</TabsTrigger>
            <TabsTrigger value="certificates">Certificates</TabsTrigger>
            <TabsTrigger value="skills">Skills</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-4">
            <LMSDashboardView />
          </TabsContent>

          <TabsContent value="courses" className="mt-4">
            <CourseLibrary onSelectCourse={setSelectedCourseId} />
          </TabsContent>

          <TabsContent value="assignments" className="mt-4">
            <AssignmentsTab />
          </TabsContent>

          <TabsContent value="certificates" className="mt-4">
            <CertificatesTab />
          </TabsContent>

          <TabsContent value="skills" className="mt-4">
            <SkillsTab />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
