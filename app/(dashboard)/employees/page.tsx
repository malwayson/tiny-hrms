"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { Plus, Search } from "lucide-react";
import { useState } from "react";

interface Employee {
  _id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: {
    _id: string;
    name: string;
  } | null;
  designation: string;
  status: "active" | "onNotice" | "inactive" | "terminated";
}

export default function EmployeesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const employees = useQuery(api.employees.list, {
    search: searchTerm || undefined,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Employees</h1>
          <p className="text-gray-600 mt-1">
            {`Manage your organization's workforce`}
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Employee
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search employees by name, email, or ID..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Employee List */}
      <Card>
        <CardHeader>
          <CardTitle>All Employees ({employees?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!employees ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : employees.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No employees found</p>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Employee
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b">
                  <tr className="text-left text-sm text-gray-600">
                    <th className="pb-3 font-medium">Employee ID</th>
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Email</th>
                    <th className="pb-3 font-medium">Department</th>
                    <th className="pb-3 font-medium">Designation</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((employee: Employee) => (
                    <tr key={employee._id} className="border-b last:border-0">
                      <td className="py-4 text-sm">{employee.employeeId}</td>
                      <td className="py-4 text-sm font-medium">
                        {employee.firstName} {employee.lastName}
                      </td>
                      <td className="py-4 text-sm text-gray-600">
                        {employee.email}
                      </td>
                      <td className="py-4 text-sm">
                        {employee.department?.name ?? "—"}
                      </td>
                      <td className="py-4 text-sm">{employee.designation}</td>
                      <td className="py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            employee.status === "active"
                              ? "bg-green-100 text-green-800"
                              : employee.status === "onNotice"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {employee.status}
                        </span>
                      </td>
                      <td className="py-4">
                        <Button variant="ghost" size="sm">
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
