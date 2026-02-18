import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";

// Query: List goals
export const listGoals = query({
  args: {
    employeeId: v.optional(v.id("employees")),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("active"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    let goals = args.employeeId
      ? await ctx.db
          .query("goals")
          .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId!))
          .collect()
      : await ctx.db.query("goals").collect();

    if (args.status && !args.employeeId) {
      goals = goals.filter((g) => g.status === args.status);
    } else if (args.status && args.employeeId) {
      goals = goals.filter((g) => g.status === args.status);
    }

    const goalsWithEmployee = await Promise.all(
      goals.map(async (goal) => {
        const employee = await ctx.db.get(goal.employeeId);
        return {
          ...goal,
          employee: employee
            ? {
                _id: employee._id,
                name: `${employee.firstName} ${employee.lastName}`,
              }
            : null,
        };
      }),
    );

    return goalsWithEmployee.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Mutation: Create goal
export const createGoal = mutation({
  args: {
    employeeId: v.id("employees"),
    title: v.string(),
    description: v.string(),
    category: v.union(
      v.literal("individual"),
      v.literal("team"),
      v.literal("organizational"),
    ),
    targetDate: v.number(),
    targetValue: v.optional(v.number()),
    unit: v.optional(v.string()),
    priority: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const goalId = await ctx.db.insert("goals", {
      ...args,
      progress: 0,
      currentValue: 0,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });

    return goalId;
  },
});

// Mutation: Update goal progress
export const updateProgress = mutation({
  args: {
    goalId: v.id("goals"),
    currentValue: v.optional(v.number()),
    progress: v.number(),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("active"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const { goalId, ...updates } = args;

    await ctx.db.patch(goalId, {
      ...updates,
      updatedAt: Date.now(),
    });

    return goalId;
  },
});

// Query: List appraisal cycles
export const listCycles = query({
  args: {
    status: v.optional(
      v.union(v.literal("draft"), v.literal("active"), v.literal("completed")),
    ),
  },
  handler: async (ctx, args) => {
    let cycles = await ctx.db.query("appraisalCycles").collect();

    if (args.status) {
      cycles = cycles.filter((c) => c.status === args.status);
    }

    return cycles.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Mutation: Create appraisal cycle
export const createCycle = mutation({
  args: {
    name: v.string(),
    startDate: v.number(),
    endDate: v.number(),
    reviewPeriodStart: v.number(),
    reviewPeriodEnd: v.number(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const cycleId = await ctx.db.insert("appraisalCycles", {
      ...args,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });

    return cycleId;
  },
});

// Query: List appraisals
export const listAppraisals = query({
  args: {
    cycleId: v.optional(v.id("appraisalCycles")),
    employeeId: v.optional(v.id("employees")),
    reviewerId: v.optional(v.id("employees")),
  },
  handler: async (ctx, args) => {
    let appraisals;
    if (args.cycleId) {
      appraisals = await ctx.db
        .query("appraisals")
        .withIndex("by_cycle", (q) => q.eq("cycleId", args.cycleId!))
        .collect();
    } else if (args.employeeId) {
      appraisals = await ctx.db
        .query("appraisals")
        .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId!))
        .collect();
    } else if (args.reviewerId) {
      appraisals = await ctx.db
        .query("appraisals")
        .withIndex("by_reviewer", (q) => q.eq("reviewerId", args.reviewerId!))
        .collect();
    } else {
      appraisals = await ctx.db.query("appraisals").collect();
    }

    const appraisalsWithDetails = await Promise.all(
      appraisals.map(async (appraisal) => {
        const employee = (await ctx.db.get(
          appraisal.employeeId,
        )) as Doc<"employees"> | null;
        const reviewer = (await ctx.db.get(
          appraisal.reviewerId,
        )) as Doc<"employees"> | null;
        const cycle = await ctx.db.get(appraisal.cycleId);

        return {
          ...appraisal,
          employee: employee
            ? {
                _id: employee._id,
                name: `${employee.firstName} ${employee.lastName}`,
              }
            : null,
          reviewer: reviewer
            ? {
                _id: reviewer._id,
                name: `${reviewer.firstName} ${reviewer.lastName}`,
              }
            : null,
          cycle,
        };
      }),
    );

    return appraisalsWithDetails;
  },
});

// Mutation: Submit self appraisal
export const submitSelfAppraisal = mutation({
  args: {
    appraisalId: v.id("appraisals"),
    selfRating: v.number(),
    selfComments: v.string(),
  },
  handler: async (ctx, args) => {
    const { appraisalId, ...updates } = args;

    await ctx.db.patch(appraisalId, {
      ...updates,
      status: "selfCompleted",
      updatedAt: Date.now(),
    });

    return appraisalId;
  },
});

// Mutation: Submit manager appraisal
export const submitManagerAppraisal = mutation({
  args: {
    appraisalId: v.id("appraisals"),
    managerRating: v.number(),
    managerComments: v.string(),
    finalRating: v.number(),
    strengths: v.array(v.string()),
    areasOfImprovement: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const { appraisalId, ...updates } = args;

    await ctx.db.patch(appraisalId, {
      ...updates,
      status: "completed",
      updatedAt: Date.now(),
    });

    return appraisalId;
  },
});
