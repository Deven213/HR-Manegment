import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { referralService } from "@/services/referralService";

export function useReferralDashboard() {
  return useQuery({
    queryKey: ["referral_dashboard"],
    queryFn: () => referralService.getDashboard(),
  });
}

export function useReferrals(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["referrals", params],
    queryFn: () => referralService.getReferrals(params),
  });
}

export function useReferralRewards(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["referral_rewards", params],
    queryFn: () => referralService.getRewards(params),
  });
}

export function useCreateReferral() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: any) => referralService.createReferral(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["referrals"] });
      qc.invalidateQueries({ queryKey: ["referral_dashboard"] });
      qc.invalidateQueries({ queryKey: ["candidates"] });
      qc.invalidateQueries({ queryKey: ["job_applications"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useUpdateReferral() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) => referralService.updateReferral(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["referrals"] });
      qc.invalidateQueries({ queryKey: ["referral_dashboard"] });
      qc.invalidateQueries({ queryKey: ["referral_rewards"] });
    },
  });
}

export function useUpdateReward() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) => referralService.updateReward(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["referral_rewards"] });
      qc.invalidateQueries({ queryKey: ["referral_dashboard"] });
    },
  });
}
