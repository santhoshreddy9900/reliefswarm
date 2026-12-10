import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";

const tooltipStyle = {
  background: "hsl(218 39% 14%)",
  border: "1px solid hsl(217 30% 22%)",
  borderRadius: 12,
  fontSize: 12,
  color: "#F1F5F9",
  boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
};

export function SeverityDonut({ data }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="relative h-[228px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="92%"
            paddingAngle={2}
            stroke="none"
            animationDuration={900}
          >
            {data.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "#F1F5F9" }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-3xl font-semibold text-slate-50">{total}</span>
        <span className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Incidents</span>
      </div>
    </div>
  );
}

export function OrderFlowBars({ data }) {
  return (
    <div className="h-[228px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 12, top: 4, bottom: 4 }} barSize={16}>
          <CartesianGrid horizontal={false} stroke="hsl(217 30% 18%)" strokeDasharray="3 6" />
          <XAxis type="number" tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="status"
            tick={{ fill: "#94A3B8", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={92}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
          <Bar dataKey="count" radius={[0, 6, 6, 0]} animationDuration={900}>
            {data.map((item) => (
              <Cell key={item.status} fill={item.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityTimeline({ data }) {
  return (
    <div className="h-[248px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#28C5E8" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#28C5E8" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="deliveredFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22C58B" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#22C58B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(217 30% 18%)" strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip contentStyle={tooltipStyle} />
          <Area
            type="monotone"
            dataKey="raised"
            name="Orders raised"
            stroke="#28C5E8"
            strokeWidth={2}
            fill="url(#ordersFill)"
            animationDuration={1000}
          />
          <Area
            type="monotone"
            dataKey="delivered"
            name="Deliveries completed"
            stroke="#22C58B"
            strokeWidth={2}
            fill="url(#deliveredFill)"
            animationDuration={1000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}