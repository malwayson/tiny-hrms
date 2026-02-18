"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Attendance</h1>
          <p className="text-gray-600 mt-1">
            Track employee attendance and manage shifts
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Mark Attendance
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{`Today's Attendance`}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">
            Attendance tracking module - Coming soon
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
