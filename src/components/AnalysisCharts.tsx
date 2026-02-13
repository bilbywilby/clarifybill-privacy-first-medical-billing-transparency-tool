import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AnalysisResult } from '@/lib/privacy-engine';
import { motion } from 'framer-motion';
interface AnalysisChartsProps {
  data: AnalysisResult;
}
const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#6366F1'];
export function AnalysisCharts({ data }: AnalysisChartsProps) {
  const barData = data.findings.map(f => ({
    name: f.code,
    Charged: f.chargedAmount,
    Benchmark: data.jurisdiction === 'PA' ? f.benchmark?.paMarketplaceAvg : f.benchmark?.avgCost || 0
  }));
  const varianceData = [
    { name: 'Normal', value: data.findings.filter(f => f.diffPercent <= 10).length },
    { name: 'Elevated', value: data.findings.filter(f => f.diffPercent > 10 && f.diffPercent <= 30).length },
    { name: 'Critical', value: data.findings.filter(f => f.diffPercent > 30).length },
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
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Cost Variance by CPT</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="name" fontSize={10} stroke="hsl(var(--muted-foreground))" />
              <YAxis fontSize={10} stroke="hsl(var(--muted-foreground))" />
              <Tooltip 
                contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                itemStyle={{ fontSize: '12px' }}
              />
              <Bar dataKey="Charged" fill="#0F766E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Benchmark" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Risk Distribution</CardTitle>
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
              >
                {varianceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-sm">Cumulative Savings Potential</CardTitle>
        </CardHeader>
        <CardContent className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cumulativeSavings}>
              <defs>
                <linearGradient id="colorSavings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#0F766E" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="step" fontSize={10} />
              <YAxis fontSize={10} />
              <Tooltip />
              <Area type="monotone" dataKey="savings" stroke="#0F766E" fillOpacity={1} fill="url(#colorSavings)" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}