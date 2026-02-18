import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Query: List all departments
export const list = query({
  args: {
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let departments = await ctx.db.query("departments").collect();

    if (!args.includeInactive) {
      departments = departments.filter((d) => d.isActive);
    }

    // Get department head details
    const departmentsWithHead = await Promise.all(
      departments.map(async (dept) => {
        const head = dept.headId ? await ctx.db.get(dept.headId) : null;
        const employeeCount = await ctx.db
          .query("employees")
          .withIndex("by_department", (q) => q.eq("departmentId", dept._id))
          .collect()
          .then((emps) => emps.length);

        return {
          ...dept,
          head: head
            ? {
                _id: head._id,
                name: `${head.firstName} ${head.lastName}`,
              }
            : null,
          employeeCount,
        };
      }),
    );

    return departmentsWithHead;
  },
});

// Query: Get department by ID
export const getById = query({
  args: { id: v.id("departments") },
  handler: async (ctx, args) => {
    const department = await ctx.db.get(args.id);
    if (!department) return null;

    const head = department.headId ? await ctx.db.get(department.headId) : null;

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_department", (q) => q.eq("departmentId", args.id))
      .collect();

    return {
      ...department,
      head: head
        ? {
            _id: head._id,
            name: `${head.firstName} ${head.lastName}`,
          }
        : null,
      employees,
      employeeCount: employees.length,
    };
  },
});

// Mutation: Create department
export const create = mutation({
  args: {
    name: v.string(),
    code: v.string(),
    description: v.optional(v.string()),
    headId: v.optional(v.id("employees")),
    parentDepartmentId: v.optional(v.id("departments")),
  },
  handler: async (ctx, args) => {
    // Check if code already exists
    const existing = await ctx.db
      .query("departments")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .first();

    if (existing) {
      throw new Error("Department code already exists");
    }

    const now = Date.now();
    const deptId = await ctx.db.insert("departments", {
      ...args,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return deptId;
  },
});

// Mutation: Update department
export const update = mutation({
  args: {
    id: v.id("departments"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    headId: v.optional(v.id("employees")),
    parentDepartmentId: v.optional(v.id("departments")),
    isActive: v.optional(v.boolean()),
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

// Mutation: Delete department
export const remove = mutation({
  args: { id: v.id("departments") },
  handler: async (ctx, args) => {
    // Check if there are employees in this department
    const employees = await ctx.db
      .query("employees")
      .withIndex("by_department", (q) => q.eq("departmentId", args.id))
      .collect();

    if (employees.length > 0) {
      throw new Error("Cannot delete department with active employees");
    }

    await ctx.db.delete(args.id);
    return args.id;
  },
});
