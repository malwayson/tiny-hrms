"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

export default function RecruitmentPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Recruitment</h1>
          <p className="text-gray-600 mt-1">
            Manage job postings and track applicants
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Post a Job
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Job Postings</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">Recruitment module - Coming soon</p>
        </CardContent>
      </Card>
    </div>
  );
}
