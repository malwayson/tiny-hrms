import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";

// Query: List expense categories
export const listCategories = query({
  args: {
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let categories = await ctx.db.query("expenseCategories").collect();

    if (!args.includeInactive) {
      categories = categories.filter((c) => c.isActive);
    }

    return categories;
  },
});

// Query: List expenses
export const list = query({
  args: {
    employeeId: v.optional(v.id("employees")),
    approverId: v.optional(v.id("employees")),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("submitted"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("paid"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    let expenses;
    if (args.employeeId) {
      expenses = await ctx.db
        .query("expenses")
        .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId!))
        .collect();
    } else if (args.approverId) {
      expenses = await ctx.db
        .query("expenses")
        .withIndex("by_approver", (q) => q.eq("approverId", args.approverId!))
        .collect();
    } else if (args.status) {
      expenses = await ctx.db
        .query("expenses")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .collect();
    } else {
      expenses = await ctx.db.query("expenses").collect();
    }
    if (args.status && (args.approverId || args.employeeId)) {
      expenses = expenses.filter((exp) => exp.status === args.status);
    }

    const expensesWithDetails = await Promise.all(
      expenses.map(async (expense) => {
        const employee = (await ctx.db.get(
          expense.employeeId,
        )) as Doc<"employees"> | null;
        const category = await ctx.db.get(expense.categoryId);
        const approver = expense.approverId
          ? ((await ctx.db.get(expense.approverId)) as Doc<"employees"> | null)
          : null;

        return {
          ...expense,
          employee: employee
            ? {
                _id: employee._id,
                name: `${employee.firstName} ${employee.lastName}`,
                employeeId: employee.employeeId,
              }
            : null,
          category,
          approver: approver
            ? {
                _id: approver._id,
                name: `${approver.firstName} ${approver.lastName}`,
              }
            : null,
        };
      }),
    );

    return expensesWithDetails.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Mutation: Create expense claim
export const create = mutation({
  args: {
    employeeId: v.id("employees"),
    categoryId: v.id("expenseCategories"),
    amount: v.number(),
    currency: v.string(),
    expenseDate: v.number(),
    description: v.string(),
    receiptStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const expenseId = await ctx.db.insert("expenses", {
      ...args,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });

    return expenseId;
  },
});

// Mutation: Submit expense for approval
export const submit = mutation({
  args: {
    expenseId: v.id("expenses"),
  },
  handler: async (ctx, args) => {
    const expense = await ctx.db.get(args.expenseId);
    if (!expense) {
      throw new Error("Expense not found");
    }

    if (expense.status !== "draft") {
      throw new Error("Expense is not in draft status");
    }

    // Get employee's manager as approver
    const employee = await ctx.db.get(expense.employeeId);
    const approverId = employee?.managerId;

    await ctx.db.patch(args.expenseId, {
      status: "submitted",
      approverId,
      updatedAt: Date.now(),
    });

    return args.expenseId;
  },
});

// Mutation: Approve/Reject expense
export const updateStatus = mutation({
  args: {
    expenseId: v.id("expenses"),
    status: v.union(
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("paid"),
    ),
    approverId: v.id("employees"),
    rejectionReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const expense = await ctx.db.get(args.expenseId);
    if (!expense) {
      throw new Error("Expense not found");
    }

    const now = Date.now();
    const updates: {
      status: "approved" | "rejected" | "paid";
      approverId: Id<"employees">;
      updatedAt: number;
      approvedDate?: number;
      rejectionReason?: string;
      paymentDate?: number;
    } = {
      status: args.status,
      approverId: args.approverId,
      updatedAt: now,
    };

    if (args.status === "approved") {
      updates.approvedDate = now;
    } else if (args.status === "rejected") {
      updates.rejectionReason = args.rejectionReason;
    } else if (args.status === "paid") {
      updates.paymentDate = now;
    }

    await ctx.db.patch(args.expenseId, updates);

    return args.expenseId;
  },
});

// Query: Get expense summary
export const getSummary = query({
  args: {
    employeeId: v.id("employees"),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId))
      .collect();

    let filteredExpenses = expenses;

    if (args.startDate) {
      filteredExpenses = filteredExpenses.filter(
        (e) => e.expenseDate >= args.startDate!,
      );
    }
    if (args.endDate) {
      filteredExpenses = filteredExpenses.filter(
        (e) => e.expenseDate <= args.endDate!,
      );
    }

    const totalAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const approved = filteredExpenses.filter(
      (e) => e.status === "approved",
    ).length;
    const pending = filteredExpenses.filter(
      (e) => e.status === "submitted",
    ).length;
    const rejected = filteredExpenses.filter(
      (e) => e.status === "rejected",
    ).length;
    const paid = filteredExpenses.filter((e) => e.status === "paid").length;

    const byCategoryTotal = filteredExpenses.reduce(
      (acc, e) => {
        const catId = e.categoryId;
        acc[catId] = (acc[catId] || 0) + e.amount;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      totalExpenses: filteredExpenses.length,
      totalAmount,
      approved,
      pending,
      rejected,
      paid,
      byCategory: byCategoryTotal,
    };
  },
});
