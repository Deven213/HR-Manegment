import { useState, useMemo, useCallback } from "react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { AssetsPageSkeleton } from "@/components/shared/skeletons";
import SearchInput from "@/components/shared/SearchInput";
import EmptyState from "@/components/shared/EmptyState";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { usePaginatedAssets, useCreateAsset } from "@/hooks/useSupabaseQuery";
import { Package, Laptop, Smartphone, Monitor, Car, Wrench, Plus, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import type { Asset } from "@/types";

const typeIcons: Record<string, React.ElementType> = {
  laptop: Laptop, mobile: Smartphone, monitor: Monitor, vehicle: Car, equipment: Wrench,
};

// ── Asset Card ─────────────────────────────────────────
function AssetCard({ asset }: { asset: Asset }) {
  const Icon = typeIcons[asset.type] || Package;
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center"><Icon className="w-5 h-5" /></div>
        <StatusBadge status={asset.status} variant="asset" />
      </div>
      <h3 className="font-semibold">{asset.name}</h3>
      <p className="text-xs text-muted-foreground font-mono mt-1">{asset.asset_id} • {asset.serial_number || "—"}</p>
      <div className="mt-3 pt-3 border-t space-y-1.5">
        <div className="flex justify-between text-xs"><span className="text-muted-foreground">Condition</span><span className="capitalize font-medium">{asset.condition}</span></div>
        <div className="flex justify-between text-xs"><span className="text-muted-foreground">Purchased</span><span>{asset.purchase_date || "—"}</span></div>
        {asset.employees?.name && (
          <div className="flex justify-between text-xs"><span className="text-muted-foreground">Assigned to</span><span className="font-medium">{asset.employees.name}</span></div>
        )}
      </div>
    </div>
  );
}

// ── Add Asset Dialog ───────────────────────────────────
interface AddAssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assetCount: number;
}

function AddAssetDialog({ open, onOpenChange, assetCount }: AddAssetDialogProps) {
  const createAsset = useCreateAsset();
  const [form, setForm] = useState({ name: "", type: "", serial_number: "", purchase_date: "" });

  const handleSubmit = useCallback(async () => {
    if (!form.name || !form.type) { toast.error("Name and type required"); return; }
    const assetId = `AST${String(assetCount + 1).padStart(3, "0")}`;
    try {
      await createAsset.mutateAsync({ name: form.name, asset_id: assetId, type: form.type, serial_number: form.serial_number || undefined, purchase_date: form.purchase_date || undefined });
      toast.success("Asset added");
      onOpenChange(false);
      setForm({ name: "", type: "", serial_number: "", purchase_date: "" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to add asset";
      toast.error(message);
    }
  }, [form, assetCount, createAsset, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Asset</DialogTitle>
          <DialogDescription>Register a new company asset.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Asset Name</Label><Input placeholder='MacBook Pro 16"' value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="laptop">Laptop</SelectItem>
                  <SelectItem value="mobile">Mobile</SelectItem>
                  <SelectItem value="monitor">Monitor</SelectItem>
                  <SelectItem value="vehicle">Vehicle</SelectItem>
                  <SelectItem value="equipment">Equipment</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Serial Number</Label><Input placeholder="SN-2024-001" value={form.serial_number} onChange={e => setForm(p => ({ ...p, serial_number: e.target.value }))} /></div>
            <div className="space-y-2"><Label>Purchase Date</Label><Input type="date" value={form.purchase_date} onChange={e => setForm(p => ({ ...p, purchase_date: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createAsset.isPending}>{createAsset.isPending ? "Adding..." : "Add Asset"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ──────────────────────────────────────────
export default function AssetsPage() {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 18; // divisible by 3 for grid

  const handleSearchChange = useCallback((v: string) => { setSearch(v); setPage(1); }, []);

  const { data: result, isLoading } = usePaginatedAssets({ page, pageSize, search });
  const assets = result?.data || [];
  const total = result?.total || 0;

  const filtered = useMemo(() =>
    assets.filter((a) => {
      const matchType = typeFilter === "all" || a.type === typeFilter;
      return matchType;
    }),
    [assets, typeFilter]
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (isLoading && !result) return <AssetsPageSkeleton />;

  return (
    <ErrorBoundary>
      <PageHeader title="Assets" subtitle={`${total.toLocaleString()} total assets`} action={canManage ? { label: "Add Asset", icon: Plus, onClick: () => setShowAdd(true) } : undefined} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Assets" value={total.toLocaleString()} icon={Package} color="primary" delay={0} />
        <StatCard title="Assigned" value={assets.filter(a => a.status === "assigned").length} icon={Laptop} color="success" delay={0.05} />
        <StatCard title="Available" value={assets.filter(a => a.status === "available").length} icon={Monitor} color="info" delay={0.1} />
        <StatCard title="Maintenance" value={assets.filter(a => a.status === "maintenance").length} icon={Wrench} color="warning" delay={0.15} />
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <SearchInput value={search} onChange={handleSearchChange} placeholder="Search assets..." />
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="laptop">Laptop</SelectItem>
            <SelectItem value="mobile">Mobile</SelectItem>
            <SelectItem value="monitor">Monitor</SelectItem>
            <SelectItem value="vehicle">Vehicle</SelectItem>
            <SelectItem value="equipment">Equipment</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((asset) => <AssetCard key={asset.id} asset={asset} />)}
        {filtered.length === 0 && <div className="col-span-full"><EmptyState title="No assets found" /></div>}
      </motion.div>

      {total > 0 && (
        <div className="flex items-center justify-between px-4 py-3 mt-4 border rounded-lg bg-card">
          <p className="text-sm text-muted-foreground">
            {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} of {total.toLocaleString()}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page <= 1} onClick={() => setPage(1)}>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm px-2 font-medium">{page} / {totalPages}</span>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <AddAssetDialog open={showAdd} onOpenChange={setShowAdd} assetCount={total} />
    </ErrorBoundary>
  );
}
