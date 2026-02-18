import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Query: Get all employees with filters
export const list = query({
  args: {
    departmentId: v.optional(v.id("departments")),
    status: v.optional(
      v.union(
        v.literal("active"),
        v.literal("onNotice"),
        v.literal("inactive"),
        v.literal("terminated"),
      ),
    ),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let employees = await ctx.db.query("employees").collect();

    // Filter by department
    if (args.departmentId) {
      employees = employees.filter(
        (emp) => emp.departmentId === args.departmentId,
      );
    }

    // Filter by status
    if (args.status) {
      employees = employees.filter((emp) => emp.status === args.status);
    }

    // Search
    if (args.search) {
      const searchLower = args.search.toLowerCase();
      employees = employees.filter(
        (emp) =>
          emp.firstName.toLowerCase().includes(searchLower) ||
          emp.lastName.toLowerCase().includes(searchLower) ||
          emp.email.toLowerCase().includes(searchLower) ||
          emp.employeeId.toLowerCase().includes(searchLower),
      );
    }

    // Get department details for each employee
    const employeesWithDept = await Promise.all(
      employees.map(async (emp) => {
        const department = emp.departmentId
          ? await ctx.db.get(emp.departmentId)
          : null;
        const manager = emp.managerId ? await ctx.db.get(emp.managerId) : null;

        return {
          ...emp,
          department,
          manager: manager
            ? {
                _id: manager._id,
                name: `${manager.firstName} ${manager.lastName}`,
              }
            : null,
        };
      }),
    );

    return employeesWithDept;
  },
});

// Query: Get employee by ID
export const getById = query({
  args: { id: v.id("employees") },
  handler: async (ctx, args) => {
    const employee = await ctx.db.get(args.id);
    if (!employee) return null;

    const department = employee.departmentId
      ? await ctx.db.get(employee.departmentId)
      : null;

    const manager = employee.managerId
      ? await ctx.db.get(employee.managerId)
      : null;

    const salaryStructure = employee.salaryStructureId
      ? await ctx.db.get(employee.salaryStructureId)
      : null;

    return {
      ...employee,
      department,
      manager: manager
        ? {
            _id: manager._id,
            name: `${manager.firstName} ${manager.lastName}`,
          }
        : null,
      salaryStructure,
    };
  },
});

// Query: Get employee by email
export const getByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const employee = await ctx.db
      .query("employees")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    return employee;
  },
});

// Mutation: Create employee
export const create = mutation({
  args: {
    employeeId: v.string(),
    firstName: v.string(),
    lastName: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    dateOfBirth: v.optional(v.number()),
    gender: v.optional(
      v.union(v.literal("male"), v.literal("female"), v.literal("other")),
    ),
    designation: v.string(),
    departmentId: v.optional(v.id("departments")),
    managerId: v.optional(v.id("employees")),
    joinDate: v.number(),
    employmentType: v.union(
      v.literal("fullTime"),
      v.literal("partTime"),
      v.literal("contract"),
      v.literal("intern"),
    ),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    country: v.optional(v.string()),
    pincode: v.optional(v.string()),
    pan: v.optional(v.string()),
    aadhaar: v.optional(v.string()),
    bankAccountNumber: v.optional(v.string()),
    bankName: v.optional(v.string()),
    ifscCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if employee ID already exists
    const existing = await ctx.db
      .query("employees")
      .withIndex("by_employeeId", (q) => q.eq("employeeId", args.employeeId))
      .first();

    if (existing) {
      throw new Error("Employee ID already exists");
    }

    // Check if email already exists
    const existingEmail = await ctx.db
      .query("employees")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (existingEmail) {
      throw new Error("Email already exists");
    }

    const now = Date.now();
    const employeeId = await ctx.db.insert("employees", {
      ...args,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    return employeeId;
  },
});

// Mutation: Update employee
export const update = mutation({
  args: {
    id: v.id("employees"),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    phone: v.optional(v.string()),
    dateOfBirth: v.optional(v.number()),
    gender: v.optional(
      v.union(v.literal("male"), v.literal("female"), v.literal("other")),
    ),
    designation: v.optional(v.string()),
    departmentId: v.optional(v.id("departments")),
    managerId: v.optional(v.id("employees")),
    employmentType: v.optional(
      v.union(
        v.literal("fullTime"),
        v.literal("partTime"),
        v.literal("contract"),
        v.literal("intern"),
      ),
    ),
    status: v.optional(
      v.union(
        v.literal("active"),
        v.literal("onNotice"),
        v.literal("inactive"),
        v.literal("terminated"),
      ),
    ),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    country: v.optional(v.string()),
    pincode: v.optional(v.string()),
    pan: v.optional(v.string()),
    aadhaar: v.optional(v.string()),
    bankAccountNumber: v.optional(v.string()),
    bankName: v.optional(v.string()),
    ifscCode: v.optional(v.string()),
    salaryStructureId: v.optional(v.id("salaryStructures")),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    await ctx.db.patch(id, {
      ...updates,
      updatedAt: Date.now(),
    });

    return id;
  },
});

// Mutation: Delete employee (soft delete by changing status)
export const remove = mutation({
  args: { id: v.id("employees") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "terminated",
      updatedAt: Date.now(),
    });
    return args.id;
  },
});

// Query: Get employee statistics
export const getStats = query({
  handler: async (ctx) => {
    const employees = await ctx.db.query("employees").collect();

    const total = employees.length;
    const active = employees.filter((e) => e.status === "active").length;
    const onNotice = employees.filter((e) => e.status === "onNotice").length;
    const inactive = employees.filter((e) => e.status === "inactive").length;

    const byDepartment = employees.reduce(
      (acc, emp) => {
        const deptId = emp.departmentId || "unassigned";
        acc[deptId] = (acc[deptId] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const byType = employees.reduce(
      (acc, emp) => {
        acc[emp.employmentType] = (acc[emp.employmentType] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      total,
      active,
      onNotice,
      inactive,
      byDepartment,
      byType,
    };
  },
});
