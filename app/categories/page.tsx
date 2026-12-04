import { AppShell } from "@/components/dashboard/app-shell"
import { CategoriesScreen } from "@/components/dashboard/categories-screen"
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/transactions/actions"
import {
  getUserContext,
  listCategoryOverview,
} from "@/lib/finance/transactions"

type CategoriesPageProps = {
  searchParams?: Promise<{
    month?: string | string[];
  }>;
};

export default async function CategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const resolvedSearchParams = await searchParams;
  const selectedMonth = Array.isArray(resolvedSearchParams?.month)
    ? resolvedSearchParams.month[0]
    : resolvedSearchParams?.month;
  const userContext = await getUserContext();
  const categories = await listCategoryOverview(selectedMonth, userContext);

  return (
    <AppShell userContext={userContext}>
      <CategoriesScreen
        categories={categories}
        createCategoryAction={createCategoryAction}
        deleteCategoryAction={deleteCategoryAction}
        updateCategoryAction={updateCategoryAction}
      />
    </AppShell>
  )
}
