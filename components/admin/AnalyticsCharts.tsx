'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

export interface AnalyticsPayload {
  registrationsOverTime: Array<{ date: string; count: number }>;
  popularGames: Array<{ game: string; tournaments: number; registrations: number }>;
  tournamentParticipation: Array<{ title: string; filled: number; capacity: number }>;
  statusBreakdown: Array<{ status: string; count: number }>;
}

const tooltipStyle = {
  backgroundColor: '#14141B',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '10px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export function AnalyticsCharts({ data }: { data: AnalyticsPayload }) {
  const hasAnyData =
    data.registrationsOverTime.length > 0 ||
    data.popularGames.length > 0 ||
    data.tournamentParticipation.length > 0;

  if (!hasAnyData) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
        title="No analytics telemetry yet"
        description="Analytics charts populate strictly from real Supabase registrations, tournaments, and games records."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
            Registrations Over Time
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Daily registration submissions across active circuits
          </p>
        </div>
        <div className="h-72 w-full">
          {data.registrationsOverTime.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] pt-16 text-center">
              No registration records yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.registrationsOverTime}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Registrations"
                  stroke="#7C3AED"
                  fill="#7C3AED"
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
            Popular Games Engagement
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Tournaments hosted and active registrations per title
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.popularGames}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="game" stroke="#A1A1AA" fontSize={11} />
              <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="tournaments" name="Tournaments" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              <Bar dataKey="registrations" name="Entries" fill="#3B82F6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
            Tournament Participation vs Capacity
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Filled slots compared against configured bracket limits
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.tournamentParticipation}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="title" stroke="#A1A1AA" fontSize={10} />
              <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="filled" name="Filled Slots" fill="#10B981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="capacity" name="Max Capacity" fill="#2E2E3E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
            Registration Outcome Breakdown
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Distribution across pending, approved, rejected, and cancelled states
          </p>
        </div>
        <div className="h-72 w-full">
          {data.statusBreakdown.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] pt-16 text-center">
              No status records yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.statusBreakdown}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <XAxis dataKey="status" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
