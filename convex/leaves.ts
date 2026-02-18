import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";

// Query: List leave types
export const listTypes = query({
  args: {
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let leaveTypes = await ctx.db.query("leaveTypes").collect();

    if (!args.includeInactive) {
      leaveTypes = leaveTypes.filter((lt) => lt.isActive);
    }

    return leaveTypes;
  },
});

// Query: Get leave balance for an employee
export const getBalance = query({
  args: {
    employeeId: v.id("employees"),
    year: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const year = args.year || new Date().getFullYear();

    const allocations = await ctx.db
      .query("leaveAllocations")
      .withIndex("by_employee_and_year", (q) =>
        q.eq("employeeId", args.employeeId).eq("year", year),
      )
      .collect();

    const balancesWithType = await Promise.all(
      allocations.map(async (alloc) => {
        const leaveType = await ctx.db.get(alloc.leaveTypeId);
        return {
          ...alloc,
          leaveType,
        };
      }),
    );

    return balancesWithType;
  },
});

// Query: List leave applications
export const listApplications = query({
  args: {
    employeeId: v.optional(v.id("employees")),
    approverId: v.optional(v.id("employees")),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("cancelled"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    let applications;
    if (args.employeeId) {
      applications = await ctx.db
        .query("leaveApplications")
        .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId!))
        .collect();
    } else if (args.approverId) {
      applications = await ctx.db
        .query("leaveApplications")
        .withIndex("by_approver", (q) => q.eq("approverId", args.approverId!))
        .collect();
    } else if (args.status) {
      applications = await ctx.db
        .query("leaveApplications")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .collect();
    } else {
      applications = await ctx.db.query("leaveApplications").collect();
    }

    if (args.status && (args.approverId || args.employeeId)) {
      applications = applications.filter((app) => app.status === args.status);
    }

    const applicationsWithDetails = await Promise.all(
      applications.map(async (app) => {
        const employee = (await ctx.db.get(
          app.employeeId,
        )) as Doc<"employees"> | null;
        const leaveType = await ctx.db.get(app.leaveTypeId);
        const approver = app.approverId
          ? ((await ctx.db.get(app.approverId)) as Doc<"employees"> | null)
          : null;

        return {
          ...app,
          employee: employee
            ? {
                _id: employee._id,
                name: `${employee.firstName} ${employee.lastName}`,
                employeeId: employee.employeeId,
              }
            : null,
          leaveType,
          approver: approver
            ? {
                _id: approver._id,
                name: `${approver.firstName} ${approver.lastName}`,
              }
            : null,
        };
      }),
    );

    return applicationsWithDetails.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Mutation: Apply for leave
export const apply = mutation({
  args: {
    employeeId: v.id("employees"),
    leaveTypeId: v.id("leaveTypes"),
    fromDate: v.number(),
    toDate: v.number(),
    halfDay: v.boolean(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    // Calculate total days
    const daysDiff =
      Math.ceil((args.toDate - args.fromDate) / (1000 * 60 * 60 * 24)) + 1;
    const totalDays = args.halfDay ? daysDiff * 0.5 : daysDiff;

    // Get current year allocation
    const year = new Date(args.fromDate).getFullYear();
    const allocation = await ctx.db
      .query("leaveAllocations")
      .withIndex("by_employee_and_year", (q) =>
        q.eq("employeeId", args.employeeId).eq("year", year),
      )
      .collect()
      .then((allocs) => allocs.find((a) => a.leaveTypeId === args.leaveTypeId));

    if (!allocation) {
      throw new Error("No leave allocation found for this leave type");
    }

    if (allocation.availableDays < totalDays) {
      throw new Error("Insufficient leave balance");
    }

    // Get employee's manager as approver
    const employee = await ctx.db.get(args.employeeId);
    const approverId = employee?.managerId;

    const now = Date.now();
    const applicationId = await ctx.db.insert("leaveApplications", {
      ...args,
      totalDays,
      status: "pending",
      approverId,
      createdAt: now,
      updatedAt: now,
    });

    // Update allocation (mark as pending)
    await ctx.db.patch(allocation._id, {
      pendingDays: allocation.pendingDays + totalDays,
      availableDays: allocation.availableDays - totalDays,
      updatedAt: now,
    });

    return applicationId;
  },
});

// Mutation: Approve/Reject leave
export const updateStatus = mutation({
  args: {
    applicationId: v.id("leaveApplications"),
    status: v.union(v.literal("approved"), v.literal("rejected")),
    approverId: v.id("employees"),
    rejectionReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const application = await ctx.db.get(args.applicationId);
    if (!application) {
      throw new Error("Leave application not found");
    }

    if (application.status !== "pending") {
      throw new Error("Leave application is not pending");
    }

    const now = Date.now();

    // Update application
    await ctx.db.patch(args.applicationId, {
      status: args.status,
      approverId: args.approverId,
      approvedDate: now,
      rejectionReason: args.rejectionReason,
      updatedAt: now,
    });

    // Update allocation
    const year = new Date(application.fromDate).getFullYear();
    const allocation = await ctx.db
      .query("leaveAllocations")
      .withIndex("by_employee_and_year", (q) =>
        q.eq("employeeId", application.employeeId).eq("year", year),
      )
      .collect()
      .then((allocs) =>
        allocs.find((a) => a.leaveTypeId === application.leaveTypeId),
      );

    if (allocation) {
      if (args.status === "approved") {
        // Move from pending to used
        await ctx.db.patch(allocation._id, {
          pendingDays: allocation.pendingDays - application.totalDays,
          usedDays: allocation.usedDays + application.totalDays,
          updatedAt: now,
        });
      } else {
        // Return to available
        await ctx.db.patch(allocation._id, {
          pendingDays: allocation.pendingDays - application.totalDays,
          availableDays: allocation.availableDays + application.totalDays,
          updatedAt: now,
        });
      }
    }

    return args.applicationId;
  },
});

// Mutation: Cancel leave application
export const cancel = mutation({
  args: {
    applicationId: v.id("leaveApplications"),
  },
  handler: async (ctx, args) => {
    const application = await ctx.db.get(args.applicationId);
    if (!application) {
      throw new Error("Leave application not found");
    }

    if (application.status === "cancelled") {
      throw new Error("Leave application is already cancelled");
    }

    const now = Date.now();

    // Update application
    await ctx.db.patch(args.applicationId, {
      status: "cancelled",
      updatedAt: now,
    });

    // Update allocation - return the days
    const year = new Date(application.fromDate).getFullYear();
    const allocation = await ctx.db
      .query("leaveAllocations")
      .withIndex("by_employee_and_year", (q) =>
        q.eq("employeeId", application.employeeId).eq("year", year),
      )
      .collect()
      .then((allocs) =>
        allocs.find((a) => a.leaveTypeId === application.leaveTypeId),
      );

    if (allocation) {
      if (application.status === "pending") {
        // Return from pending
        await ctx.db.patch(allocation._id, {
          pendingDays: allocation.pendingDays - application.totalDays,
          availableDays: allocation.availableDays + application.totalDays,
          updatedAt: now,
        });
      } else if (application.status === "approved") {
        // Return from used
        await ctx.db.patch(allocation._id, {
          usedDays: allocation.usedDays - application.totalDays,
          availableDays: allocation.availableDays + application.totalDays,
          updatedAt: now,
        });
      }
    }

    return args.applicationId;
  },
});

// Mutation: Initialize leave allocations for an employee
export const initializeAllocations = mutation({
  args: {
    employeeId: v.id("employees"),
    year: v.number(),
  },
  handler: async (ctx, args) => {
    const leaveTypes = await ctx.db
      .query("leaveTypes")
      .collect()
      .then((types) => types.filter((t) => t.isActive));

    const now = Date.now();
    const allocationIds = [];

    for (const leaveType of leaveTypes) {
      // Check if allocation already exists
      const existing = await ctx.db
        .query("leaveAllocations")
        .withIndex("by_employee_and_year", (q) =>
          q.eq("employeeId", args.employeeId).eq("year", args.year),
        )
        .collect()
        .then((allocs) => allocs.find((a) => a.leaveTypeId === leaveType._id));

      if (!existing) {
        const allocationId = await ctx.db.insert("leaveAllocations", {
          employeeId: args.employeeId,
          leaveTypeId: leaveType._id,
          year: args.year,
          totalDays: leaveType.maxDaysPerYear,
          usedDays: 0,
          pendingDays: 0,
          availableDays: leaveType.maxDaysPerYear,
          carriedForward: 0,
          createdAt: now,
          updatedAt: now,
        });
        allocationIds.push(allocationId);
      }
    }

    return allocationIds;
  },
});
