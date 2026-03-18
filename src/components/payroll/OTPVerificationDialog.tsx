import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useGenerateOTP, useVerifyOTP } from "@/hooks/usePayrollExtended";
import { ShieldCheck, KeyRound, Loader2 } from "lucide-react";

interface Props {
  open: boolean;
  purpose: string;
  onVerified: () => void;
  onClose: () => void;
}

export default function OTPVerificationDialog({ open, purpose, onVerified, onClose }: Props) {
  const generateOTP = useGenerateOTP();
  const verifyOTP = useVerifyOTP();
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const handleGenerateOTP = async () => {
    try {
      await generateOTP.mutateAsync(purpose);
      setOtpSent(true);
      toast.success("OTP has been generated. Check console logs for demo OTP.");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleVerify = async () => {
    if (!otpCode || otpCode.length !== 6) {
      toast.error("Please enter a 6-digit OTP");
      return;
    }
    setVerifying(true);
    try {
      const result = await verifyOTP.mutateAsync(otpCode);
      if (result.verified) {
        toast.success("OTP verified successfully");
        onVerified();
        setOtpCode("");
        setOtpSent(false);
      }
    } catch (e: any) {
      toast.error(e.message || "Invalid or expired OTP");
    } finally {
      setVerifying(false);
    }
  };

  const handleClose = () => {
    setOtpCode("");
    setOtpSent(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            OTP Verification
          </DialogTitle>
          <DialogDescription>
            Verify your identity before processing {purpose === "bulk_transfer" ? "bulk salary transfer" : "salary payment"}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {!otpSent ? (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <KeyRound className="w-8 h-8 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                An OTP will be sent to your registered email address for verification.
              </p>
              <Button onClick={handleGenerateOTP} disabled={generateOTP.isPending} className="w-full gap-2">
                {generateOTP.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                {generateOTP.isPending ? "Sending..." : "Send OTP"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-info/10 border border-info/20 text-sm text-center">
                OTP sent! It expires in 10 minutes.
              </div>
              <div className="space-y-2">
                <Label>Enter 6-digit OTP</Label>
                <Input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="text-center text-2xl font-mono tracking-[0.5em] h-14"
                  maxLength={6}
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleGenerateOTP} disabled={generateOTP.isPending} className="flex-1">
                  Resend
                </Button>
                <Button onClick={handleVerify} disabled={verifying || otpCode.length !== 6} className="flex-1 gap-2">
                  {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  {verifying ? "Verifying..." : "Verify"}
                </Button>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={handleClose}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
