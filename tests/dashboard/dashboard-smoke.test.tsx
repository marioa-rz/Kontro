import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { BudgetsScreen } from "@/components/dashboard/budgets-screen";
import {
  BudgetSplitChart,
  BudgetSplitTooltip,
} from "@/components/dashboard/budget-split-chart";
import {
  ExpensesByCategoryChart,
  ExpensesByCategoryTooltip,
} from "@/components/dashboard/expenses-by-category-chart";
import { CompactInput } from "@/components/dashboard/form-inputs/compact-input";
import { CompactSelect } from "@/components/dashboard/form-inputs/compact-select";
import { CompactTextarea } from "@/components/dashboard/form-inputs/compact-textarea";
import { CurrencyInput } from "@/components/dashboard/form-inputs/currency-input";
import {
  getCurrentMonthValue,
  getMonthFromSearchParams,
  withSelectedMonth,
} from "@/components/dashboard/month-route";
import { PageHeader } from "@/components/dashboard/page-header";
import { PlaceholderPage } from "@/components/dashboard/placeholder-page";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { AnimatedCard } from "@/components/ui/animated-card";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const translations: Record<string, string> = {
  "common.expense": "Expense",
  "common.income": "Income",
  "common.left": "Left",
  "common.noDataForPeriod": "No data for this period yet.",
  "common.ofTotal": "of total",
  "common.overBudget": "over budget",
  "common.planned": "Planned",
  "common.predicted": "Predicted",
  "common.spent": "Spent",
  "common.used": "used",
  "dashboard.budgetSplit.description": "Monthly budget split",
  "dashboard.budgetSplit.incomeBase": "Monthly income base",
  "dashboard.budgetSplit.title": "Budget Split",
  "dashboard.expensesByCategory.description": "Spending by category",
  "dashboard.expensesByCategory.title": "Expenses by Category",
  "dashboard.summary.currentBalance": "Current Balance",
  "dashboard.summary.accumulatedBalance": "Accumulated balance",
  "dashboard.summary.accumulatedBalanceDescription":
    "Since your first recorded transaction",
  "dashboard.summary.predictedExpenses": "Predicted Expenses",
  "dashboard.summary.totalExpenses": "Total Expenses",
  "dashboard.summary.totalIncome": "Total Income",
  "dashboard.summary.totalSaved": "Total Saved",
  "screen.budgets.rule": "50/30/20 rule",
  "data.category.health": "Health",
  "data.category.shopping": "Shopping",
  "data.group.needs": "Needs",
  "data.group.savings": "Savings",
  "data.group.wants": "Wants",
  "page.settings.description": "Coming soon",
};

vi.mock("@/lib/i18n", () => ({
  useI18n: () => ({
    formatCurrency: (value: number) => `$${value}`,
    formatDate: (value: string | Date) =>
      value instanceof Date ? value.toISOString() : value,
    formatNumber: (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat("en", options).format(value),
    locale: "en",
    t: (key: string) => translations[key] ?? key,
  }),
}));

function renderWithI18n(node: React.ReactNode) {
  return renderToStaticMarkup(node);
}

describe("month route helpers", () => {
  it("reads valid selected months and rejects malformed values", () => {
    expect(getMonthFromSearchParams(new URLSearchParams("month=2026-05"))).toBe(
      "2026-05",
    );
    expect(
      getMonthFromSearchParams(new URLSearchParams("month=may")),
    ).toBeNull();
    expect(getMonthFromSearchParams(new URLSearchParams())).toBeNull();
  });

  it("preserves existing query params when applying the selected month", () => {
    expect(
      withSelectedMonth(
        "/transactions?type=expense",
        new URLSearchParams("month=2026-05"),
      ),
    ).toBe("/transactions?type=expense&month=2026-05");
  });

  it("generates the current month in yyyy-mm format", () => {
    expect(getCurrentMonthValue()).toMatch(/^\d{4}-\d{2}$/);
  });

  it("falls back to current month when no month param is present", () => {
    expect(withSelectedMonth("/dashboard", new URLSearchParams())).toMatch(
      /month=\d{4}-\d{2}$/,
    );
  });
});

describe("dashboard component rendering", () => {
  it("renders summary cards with predicted expenses", () => {
    const html = renderWithI18n(
      <SummaryCards
        summaryData={{
          currentBalance: 1000,
          predictedExpenses: 125,
          totalExpenses: 500,
          totalIncome: 1500,
          totalSaved: 250,
          trends: {
            totalExpenses: -25,
            totalIncome: 50,
            totalSaved: 10,
          },
        }}
      />,
    );

    expect(html).toContain("Total Income");
    expect(html).toContain("Predicted");
    expect(html).not.toContain("+50.0%");
    expect(html).not.toContain("-25.0%");
  });

  it("renders one category budget list without group duplication", () => {
    const html = renderWithI18n(
      <BudgetsScreen
        budgetData={{
          needs: {
            budget: 1000,
            percentage: 40,
            plannedSpent: 500,
            spent: 400,
          },
          savings: {
            budget: 400,
            percentage: 100,
            plannedSpent: 400,
            spent: 400,
          },
          wants: {
            budget: 600,
            percentage: 125,
            plannedSpent: 800,
            spent: 750,
          },
        }}
        categories={[
          {
            canModify: true,
            color: "#f00",
            group: "needs",
            icon: "🏠",
            id: "default-health",
            isDefault: true,
            isService: false,
            label: "data.category.health",
            monthlyLimit: 0,
            name: "Health",
            spent: 0,
          },
        ]}
      />,
    );

    expect(html).toContain("Health");
    expect(html).toContain("category.noMonthlyLimit");
    expect(html).not.toContain("Needs");
    expect(html).not.toContain("Wants");
    expect(html).not.toContain("% used");
    expect(html).not.toContain("50/30/20 rule");
  });

  it("renders budget split with income base and over-budget status", () => {
    const html = renderWithI18n(
      <BudgetSplitChart
        budgetSplitData={[
          {
            amount: 1200,
            color: "#2563EB",
            maxAmount: 1000,
            nameKey: "data.group.needs",
            plannedSpentAmount: 1200,
            spentAmount: 1200,
            value: 50,
          },
          {
            amount: 100,
            color: "#FFC38A",
            maxAmount: 600,
            nameKey: "data.group.wants",
            plannedSpentAmount: 100,
            spentAmount: 100,
            value: 30,
          },
          {
            amount: 300,
            color: "#22C55E",
            maxAmount: 400,
            nameKey: "data.group.savings",
            plannedSpentAmount: 300,
            spentAmount: 300,
            value: 20,
          },
        ]}
      />,
    );

    expect(html).toContain("Monthly income base");
    expect(html).toContain("over budget");
  });

  it("renders and hides budget split tooltip content", () => {
    const payload = [
      {
        payload: {
          amount: 1200,
          color: "#2563EB",
          maxAmount: 1000,
          name: "Needs",
          nameKey: "data.group.needs",
          plannedSpentAmount: 1200,
          spentAmount: 1200,
          value: 50,
        },
      },
    ];

    expect(
      renderToStaticMarkup(
        <BudgetSplitTooltip
          active
          payload={payload}
          formatCurrency={(value) => `$${value}`}
          t={(key) => key}
        />,
      ),
    ).toContain("Needs");
    expect(
      BudgetSplitTooltip({
        active: false,
        formatCurrency: String,
        payload,
        t: (key) => key,
      }),
    ).toBeNull();
    expect(
      BudgetSplitTooltip({
        active: true,
        formatCurrency: String,
        payload: [],
        t: (key) => key,
      }),
    ).toBeNull();
  });

  it("renders expenses by category grouped by 50/30/20", () => {
    const html = renderWithI18n(
      <ExpensesByCategoryChart
        expensesByCategory={[
          {
            color: "#2563EB",
            group: "needs",
            groupKey: "data.group.needs",
            nameKey: "data.category.health",
            value: 250,
          },
          {
            color: "#FFC38A",
            group: "wants",
            groupKey: "data.group.wants",
            nameKey: "data.category.shopping",
            value: 75,
          },
          {
            color: "#22C55E",
            group: "savings",
            groupKey: "data.group.savings",
            nameKey: "data.category.investments",
            value: 0,
          },
        ]}
      />,
    );

    expect(html).toContain("Expenses by Category");
    expect(html).toContain("Health");
    expect(html).toContain("Shopping");
    expect(html).toContain("Savings");
    expect(html).toContain("76.9%");
    expect(html).toContain("23.1%");
    expect(html).toContain("0.0%");
  });

  it("renders category tooltip percentages and empty fallback", () => {
    const payload = [
      {
        payload: {
          color: "#2563EB",
          group: "needs" as const,
          groupKey: "data.group.needs",
          groupName: "Needs",
          name: "Health",
          nameKey: "data.category.health",
          value: 250,
        },
      },
    ];

    expect(
      renderToStaticMarkup(
        <ExpensesByCategoryTooltip
          active
          payload={payload}
          total={500}
          formatCurrency={(value) => `$${value}`}
          t={(key) => key}
        />,
      ),
    ).toContain("50.0%");
    expect(
      renderToStaticMarkup(
        <ExpensesByCategoryTooltip
          active
          payload={payload}
          total={0}
          formatCurrency={(value) => `$${value}`}
          t={(key) => key}
        />,
      ),
    ).toContain("0.0%");
    expect(
      ExpensesByCategoryTooltip({
        active: false,
        formatCurrency: String,
        payload,
        t: (key) => key,
        total: 500,
      }),
    ).toBeNull();
    expect(
      ExpensesByCategoryTooltip({
        active: true,
        formatCurrency: String,
        payload: [],
        t: (key) => key,
        total: 500,
      }),
    ).toBeNull();
  });

  it("renders the empty category chart state", () => {
    expect(
      renderWithI18n(<ExpensesByCategoryChart expensesByCategory={[]} />),
    ).toContain("No data for this period yet.");
  });

  it("renders compact form inputs and simple page chrome", () => {
    const html = renderWithI18n(
      <>
        <PageHeader
          title="Settings"
          description="Preferences"
          actions={<button type="button">Action</button>}
        />
        <PlaceholderPage
          icon="settings"
          titleKey="nav.settings"
          descriptionKey="page.settings.description"
        />
        <CompactInput
          id="amount"
          label="Amount"
          value="10"
          onChange={() => undefined}
          error="Required"
        />
        <CompactInput
          id="date"
          label="Date"
          type="date"
          icon={<span>calendar</span>}
          inputClassName="custom-input"
        />
        <CurrencyInput
          id="currency"
          label="Currency"
          value={25}
          onValueChange={() => undefined}
          icon={<span>money</span>}
          error="Required"
        />
        <CurrencyInput
          id="plain-currency"
          label="Plain currency"
          value={0}
          onValueChange={() => undefined}
        />
        <CompactTextarea
          id="notes"
          label="Notes"
          value="memo"
          onChange={() => undefined}
        />
        <CompactTextarea
          id="plain-notes"
          label="Plain notes"
          icon={<span>note</span>}
          placeholder="Optional"
        />
        <CompactSelect
          id="category"
          label="Category"
          value="none"
          onChange={() => undefined}
          options={[{ value: "none", label: "Receipts", icon: "💼" }]}
          disabled
        />
        <CompactSelect
          id="payment"
          label="Payment"
          value="cash"
          onChange={() => undefined}
          options={[
            { value: "cash", label: "Cash" },
            { value: "card", label: "Card", icon: "💳" },
          ]}
          addActionLabel="Add payment"
          onAddAction={() => undefined}
          error="Pick one"
        />
      </>,
    );

    expect(html).toContain("Preferences");
    expect(html).toContain("Coming soon");
    expect(html).toContain("Amount");
    expect(html).toContain("Required");
    expect(html).toContain("Notes");
  });

  it("renders summary cards with negative current balance", () => {
    const html = renderWithI18n(
      <SummaryCards
        summaryData={{
          accumulatedBalance: 400,
          currentBalance: -200,
          predictedExpenses: 0,
          totalExpenses: 1200,
          totalIncome: 1000,
          totalSaved: 0,
          trends: {
            totalExpenses: 0,
            totalIncome: 0,
            totalSaved: 0,
          },
        }}
      />,
    );

    expect(html).toContain("Current Balance");
    expect(html).toContain("Total Income");
    expect(html).toContain("Accumulated balance");
    expect(html).toContain("Since your first recorded transaction");
  });

  it("renders AnimatedCard with variant initial", () => {
    const html = renderWithI18n(
      <>
        <AnimatedCard variant="initial" index={0}>
          <span>First</span>
        </AnimatedCard>
        <AnimatedCard variant="initial" index={3}>
          <span>Second</span>
        </AnimatedCard>
        <AnimatedCard variant="page" index={1} className="custom">
          <span>Third</span>
        </AnimatedCard>
      </>,
    );

    expect(html).toContain("First");
    expect(html).toContain("Second");
    expect(html).toContain("Third");
    expect(html).toContain("custom");
  });

  it("keeps default categories visible when they have no monthly limit", () => {
    const html = renderWithI18n(
      <BudgetsScreen
        budgetData={{
          needs: {
            budget: 1000,
            percentage: 60,
            plannedSpent: 600,
            spent: 600,
          },
          savings: {
            budget: 400,
            percentage: 50,
            plannedSpent: 200,
            spent: 200,
          },
          wants: { budget: 600, percentage: 58, plannedSpent: 350, spent: 350 },
        }}
        categories={[
          {
            canModify: true,
            color: "#f00",
            group: "wants",
            icon: "🛍️",
            id: "default-shopping",
            isDefault: true,
            isService: false,
            label: "data.category.shopping",
            monthlyLimit: 0,
            name: "Shopping",
            spent: 0,
          },
        ]}
      />,
    );

    expect(html).toContain("Shopping");
    expect(html).toContain("category.noMonthlyLimit");
  });

  it("renders budget screen with total spending over budget", () => {
    // total_spent (2260) > total_budget (2000) → isOverBudget=true for total
    const html = renderWithI18n(
      <BudgetsScreen
        budgetData={{
          needs: {
            budget: 1000,
            percentage: 120,
            plannedSpent: 1200,
            spent: 1200,
          },
          savings: {
            budget: 400,
            percentage: 100,
            plannedSpent: 400,
            spent: 400,
          },
          wants: {
            budget: 600,
            percentage: 110,
            plannedSpent: 660,
            spent: 660,
          },
        }}
        categories={[
          {
            color: "#f00",
            icon: "🏠",
            id: "c1",
            label: "data.category.health",
            monthlyLimit: 500,
            spent: 600,
          },
          {
            color: "#0f0",
            icon: "🛍️",
            id: "c2",
            label: "data.category.shopping",
            monthlyLimit: 500,
            spent: 200,
          },
        ]}
      />,
    );

    expect(html).toContain("over budget");
  });

  it("renders budget pie chart cells when split data is provided", () => {
    const html = renderWithI18n(
      <BudgetsScreen
        budgetData={{
          needs: {
            budget: 1000,
            percentage: 50,
            plannedSpent: 500,
            spent: 500,
          },
          savings: {
            budget: 400,
            percentage: 50,
            plannedSpent: 200,
            spent: 200,
          },
          wants: { budget: 600, percentage: 50, plannedSpent: 300, spent: 300 },
        }}
        categories={[]}
      />,
    );

    expect(html).toContain("screen.budgets.categoryBudgets");
  });
});
