import { useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import RecruitmentDashboard from "@/components/recruitment/RecruitmentDashboard";
import JobOpeningsTab from "@/components/recruitment/JobOpeningsTab";
import CandidatesTab from "@/components/recruitment/CandidatesTab";
import ApplicationsTab from "@/components/recruitment/ApplicationsTab";
import InterviewsTab from "@/components/recruitment/InterviewsTab";
import CandidatePipeline from "@/components/recruitment/CandidatePipeline";
import ReferralsTab from "@/components/referrals/ReferralsTab";
import ReferralDashboard from "@/components/referrals/ReferralDashboard";
import ReferralRewardsTab from "@/components/referrals/ReferralRewardsTab";

export default function RecruitmentPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("dashboard");
  const hrAdmin = isHROrAdmin(user?.role);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment"
        subtitle="Manage job openings, candidates, interviews, and referrals"
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-9 lg:w-auto lg:inline-grid">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="jobs">Job Openings</TabsTrigger>
          <TabsTrigger value="candidates">Candidates</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="interviews">Interviews</TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="referrals">Referrals</TabsTrigger>
          <TabsTrigger value="referral-dashboard">Referral Stats</TabsTrigger>
          <TabsTrigger value="rewards">Rewards</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="mt-6">
          <RecruitmentDashboard />
        </TabsContent>

        <TabsContent value="jobs" className="mt-6">
          <JobOpeningsTab isHRAdmin={hrAdmin} />
        </TabsContent>

        <TabsContent value="candidates" className="mt-6">
          <CandidatesTab isHRAdmin={hrAdmin} />
        </TabsContent>

        <TabsContent value="applications" className="mt-6">
          <ApplicationsTab isHRAdmin={hrAdmin} />
        </TabsContent>

        <TabsContent value="interviews" className="mt-6">
          <InterviewsTab isHRAdmin={hrAdmin} />
        </TabsContent>

        <TabsContent value="pipeline" className="mt-6">
          <CandidatePipeline />
        </TabsContent>

        <TabsContent value="referrals" className="mt-6">
          <ReferralsTab />
        </TabsContent>

        <TabsContent value="referral-dashboard" className="mt-6">
          <ReferralDashboard />
        </TabsContent>

        <TabsContent value="rewards" className="mt-6">
          <ReferralRewardsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
