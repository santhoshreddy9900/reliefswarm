import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { inputClass, selectClass, textareaClass, primaryButton, labelClass } from "@/lib/ui";

const TYPES = ["flood", "earthquake", "cyclone", "landslide", "supply_disruption", "humanitarian", "other"];

const EMPTY = {
  name: "",
  type: "flood",
  severity: "high",
  status: "active",
  district: "",
  lat: "12.9716",
  lng: "77.5946",
  affected_population: "",
  description: "",
  source: "Control room",
};

export default function DisasterForm({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Give the incident a name");
      return;
    }
    setSaving(true);
    try {
      await base44.entities.Disaster.create({
        name: form.name.trim(),
        type: form.type,
        severity: form.severity,
        status: form.status,
        district: form.district.trim() || "Bengaluru",
        lat: Number(form.lat) || 12.9716,
        lng: Number(form.lng) || 77.5946,
        affected_population: Number(form.affected_population) || 0,
        evacuated: 0,
        shelters_open: 0,
        description: form.description.trim(),
        source: form.source.trim(),
        reported_at: new Date().toISOString(),
        area_radius_km: 1.5,
      });
      toast.success("Incident logged and visible to the swarm");
      setForm(EMPTY);
      setOpen(false);
      onCreated?.();
    } catch (error) {
      toast.error(error?.message || "Could not log the incident");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className={primaryButton}>
          <Plus className="h-4 w-4" />
          Report incident
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/[0.08] bg-popover sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-slate-50">
            Report an incident
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className={labelClass}>Incident name</label>
            <input className={inputClass} value={form.name} onChange={update("name")} placeholder="e.g. Varthur Lake Overflow" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Emergency type</label>
              <select className={selectClass} value={form.type} onChange={update("type")}>
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Severity</label>
              <select className={selectClass} value={form.severity} onChange={update("severity")}>
                {["critical", "high", "moderate", "low"].map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>District / zone</label>
              <input className={inputClass} value={form.district} onChange={update("district")} placeholder="South-East Bengaluru" />
            </div>
            <div>
              <label className={labelClass}>Affected population</label>
              <input
                className={inputClass}
                value={form.affected_population}
                onChange={update("affected_population")}
                type="number"
                min="0"
                placeholder="12000"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Latitude</label>
              <input className={inputClass} value={form.lat} onChange={update("lat")} />
            </div>
            <div>
              <label className={labelClass}>Longitude</label>
              <input className={inputClass} value={form.lng} onChange={update("lng")} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Situation summary</label>
            <textarea
              className={textareaClass}
              rows={3}
              value={form.description}
              onChange={update("description")}
              placeholder="What happened, what is at risk, what has been deployed so far."
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-3.5 py-2 text-[12.5px] text-slate-400 hover:text-slate-200">
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {saving ? "Logging…" : "Log incident"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}