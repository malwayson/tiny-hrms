"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { Clock, FileText, TrendingUp, Users } from "lucide-react";

export default function DashboardPage() {
  const employeeStats = useQuery(api.employees.getStats);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Welcome to your HR management dashboard
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Employees"
          value={employeeStats?.total ?? 0}
          icon={<Users className="h-6 w-6" />}
          trend="+12% from last month"
        />
        <StatCard
          title="Active Employees"
          value={employeeStats?.active ?? 0}
          icon={<TrendingUp className="h-6 w-6" />}
          trend={`${employeeStats?.onNotice ?? 0} on notice`}
        />
        <StatCard
          title="Pending Leaves"
          value={0}
          icon={<FileText className="h-6 w-6" />}
          trend="To be reviewed"
        />
        <StatCard
          title="Present Today"
          value={0}
          icon={<Clock className="h-6 w-6" />}
          trend="Real-time data"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              No recent activities to display
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">No upcoming events</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Approvals</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">No pending approvals</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  trend,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  trend?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">
          {title}
        </CardTitle>
        <div className="text-primary">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value}</div>
        {trend && <p className="text-xs text-gray-600 mt-1">{trend}</p>}
      </CardContent>
    </Card>
  );
}
