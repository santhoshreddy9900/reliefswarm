import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { inputClass, selectClass, textareaClass, primaryButton, labelClass } from "@/lib/ui";

export default function OrderForm({ disasters = [], suppliers = [], onCreated }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    disaster_id: "",
    priority: "high",
    destination: "",
    district: "",
    items_summary: "",
    total_units: "",
    supplier_id: "",
    notes: "",
  });

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.destination.trim()) {
      toast.error("Enter a delivery destination");
      return;
    }
    const disaster = disasters.find((item) => item.id === form.disaster_id);
    const supplier = suppliers.find((item) => item.id === form.supplier_id);
    setSaving(true);
    try {
      await base44.entities.ReliefOrder.create({
        order_code: `RS-${Math.floor(1000 + Math.random() * 8999)}`,
        disaster_id: disaster?.id,
        disaster_name: disaster?.name,
        priority: form.priority,
        status: "pending",
        destination: form.destination.trim(),
        district: form.district.trim() || disaster?.district || "Bengaluru",
        lat: disaster?.lat ?? 12.9716,
        lng: disaster?.lng ?? 77.5946,
        items_summary: form.items_summary.trim() || "Relief supplies",
        total_units: Number(form.total_units) || 0,
        supplier_id: supplier?.id,
        supplier_name: supplier?.name,
        requested_by: "Operations desk",
        notes: form.notes.trim(),
      });
      toast.success("Relief order raised");
      setForm({ disaster_id: "", priority: "high", destination: "", district: "", items_summary: "", total_units: "", supplier_id: "", notes: "" });
      setOpen(false);
      onCreated?.();
    } catch (error) {
      toast.error(error?.message || "Could not raise the order");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className={primaryButton}>
          <Plus className="h-4 w-4" />
          New relief order
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/[0.08] bg-popover sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-slate-50">Raise a relief order</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className={labelClass}>Linked incident</label>
            <select className={selectClass} value={form.disaster_id} onChange={update("disaster_id")}>
              <option value="">Select an incident</option>
              {disasters.map((disaster) => (
                <option key={disaster.id} value={disaster.id}>
                  {disaster.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Priority</label>
              <select className={selectClass} value={form.priority} onChange={update("priority")}>
                {["critical", "high", "medium", "low"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Fulfilling supplier</label>
              <select className={selectClass} value={form.supplier_id} onChange={update("supplier_id")}>
                <option value="">Auto-assign</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Destination</label>
              <input className={inputClass} value={form.destination} onChange={update("destination")} placeholder="Relief camp or ward" />
            </div>
            <div>
              <label className={labelClass}>District</label>
              <input className={inputClass} value={form.district} onChange={update("district")} placeholder="South-East Bengaluru" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Load summary</label>
              <input className={inputClass} value={form.items_summary} onChange={update("items_summary")} placeholder="Meal kits + water" />
            </div>
            <div>
              <label className={labelClass}>Total units</label>
              <input className={inputClass} type="number" min="0" value={form.total_units} onChange={update("total_units")} placeholder="1200" />
            </div>
          </div>

          <div>
            <label className={labelClass}>Coordination notes</label>
            <textarea className={textareaClass} rows={2} value={form.notes} onChange={update("notes")} placeholder="Access constraints, contacts, handling." />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-3.5 py-2 text-[12.5px] text-slate-400 hover:text-slate-200">
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {saving ? "Raising…" : "Raise order"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}