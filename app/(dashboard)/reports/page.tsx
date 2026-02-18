"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports & Analytics</h1>
        <p className="text-gray-600 mt-1">
          View comprehensive HR analytics and reports
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Employee Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Generate employee headcount, turnover, and demographic reports
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Track attendance patterns and generate compliance reports
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payroll Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              View salary summaries, tax reports, and statutory compliance
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performance Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Analyze performance metrics and appraisal trends
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
