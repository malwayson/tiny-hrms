"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

export default function PayrollPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Payroll</h1>
          <p className="text-gray-600 mt-1">
            Manage salaries, payslips, and tax compliance
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Process Payroll
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payroll Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">Payroll module - Coming soon</p>
        </CardContent>
      </Card>
    </div>
  );
}
