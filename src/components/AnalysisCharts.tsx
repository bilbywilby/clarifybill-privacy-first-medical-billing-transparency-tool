import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AnalysisResult } from '@/lib/privacy-engine';
import { motion } from 'framer-motion';
import { FileQuestion } from 'lucide-react';
interface AnalysisChartsProps {
  data: AnalysisResult;
}
const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#0F766E'];
const CustomTooltip = ({ active, payload, label, jurisdiction }: any) => {
  if (active && payload && payload.length) {
    const charged = payload[0].value;
    const benchmark = payload[1]?.value || 0;
    const savings = Math.max(0, charged - benchmark);
    return (
      <div className="bg-card border rounded-lg shadow-xl p-3 text-xs">
        <p className="font-bold mb-1 border-b pb-1">CPT Code: {label}</p>
        <p className="flex justify-between gap-4">
          <span className="text-muted-foreground">Charged:</span>
          <span className="font-mono">${charged.toFixed(2)}</span>
        </p>
        <p className="flex justify-between gap-4">
          <span className="text-muted-foreground">{jurisdiction === 'PA' ? 'PA Avg:' : 'Medicare:'}</span>
          <span className="font-mono">${benchmark.toFixed(2)}</span>
        </p>
        {savings > 0 && (
          <p className="flex justify-between gap-4 mt-1 pt-1 border-t text-emerald-600 font-bold">
            <span>Potential Savings:</span>
            <span>${savings.toFixed(2)}</span>
          </p>
        )}
      </div>
    );
  }
  return null;
};
export function AnalysisCharts({ data }: AnalysisChartsProps) {
  if (data.findings.length === 0) {
    return (
      <Card className="col-span-2 py-20 flex flex-col items-center justify-center border-dashed text-muted-foreground">
        <FileQuestion className="w-12 h-12 mb-4 opacity-20" />
        <p>No billing codes identified for visualization.</p>
        <p className="text-xs">Ensure your document contains standard 5-digit CPT codes.</p>
      </Card>
    );
  }
  const barData = data.findings.map(f => ({
    name: f.code,
    Charged: f.chargedAmount,
    Benchmark: data.jurisdiction === 'PA' ? f.benchmark?.paMarketplaceAvg : f.benchmark?.avgCost || 0
  }));
  const varianceData = [
    { name: 'Fair Price', value: data.findings.filter(f => f.diffPercent <= 10).length },
    { name: 'Elevated', value: data.findings.filter(f => f.diffPercent > 10 && f.diffPercent <= 30).length },
    { name: 'Anomaly', value: data.findings.filter(f => f.diffPercent > 30).length },
  ].filter(v => v.value > 0);
  const cumulativeSavings = data.findings.reduce((acc, f, i) => {
    const prev = i > 0 ? acc[i - 1].savings : 0;
    const ref = (data.jurisdiction === 'PA' ? f.benchmark?.paMarketplaceAvg : f.benchmark?.avgCost) || 0;
    const currentSavings = Math.max(0, f.chargedAmount - ref);
    acc.push({ step: i + 1, savings: prev + currentSavings });
    return acc;
  }, [] as { step: number; savings: number }[]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid md:grid-cols-2 gap-6"
    >
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Charge vs Benchmark (USD)</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="name" fontSize={10} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
              <YAxis fontSize={10} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip jurisdiction={data.jurisdiction} />} />
              <Bar dataKey="Charged" fill="#0F766E" radius={[4, 4, 0, 0]} barSize={32} />
              <Bar dataKey="Benchmark" fill="#CBD5E1" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Variance Distribution</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={varianceData}
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {varianceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px' }} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="md:col-span-2 shadow-sm border-teal-100 dark:border-teal-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">Negotiation Leverage (Cumulative Potential Savings)</CardTitle>
        </CardHeader>
        <CardContent className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cumulativeSavings} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSavings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#0F766E" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="step" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip labelFormatter={(v) => `Item ${v}`} />
              <Area type="monotone" dataKey="savings" stroke="#0F766E" strokeWidth={3} fillOpacity={1} fill="url(#colorSavings)" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}