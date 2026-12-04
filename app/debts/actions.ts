"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  createPersonalDebt,
  deletePersonalDebt,
  recordPersonalDebtPayment,
} from "@/lib/finance/personal-debts";

const uuidSchema = z.string().uuid();
const amountSchema = z.coerce.number().finite().positive().max(1_000_000_000);

function revalidateDebtViews() {
  revalidatePath("/dashboard");
  revalidatePath("/debts");
  revalidatePath("/payments");
  revalidatePath("/reports");
  revalidatePath("/transactions");
}

const createPersonalDebtSchema = z.object({
  counterparty: z.string().trim().max(160).optional(),
  dueDate: z.union([z.literal(""), z.string().date()]).optional(),
  name: z.string().trim().min(1).max(160),
  principal: amountSchema,
});

export async function createPersonalDebtAction(formData: FormData) {
  const parsed = createPersonalDebtSchema.safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) return;

  await createPersonalDebt(parsed.data);
  revalidateDebtViews();
}

export async function recordPersonalDebtPaymentAction(formData: FormData) {
  const debtId = uuidSchema.safeParse(formData.get("debtId"));
  const amount = amountSchema.safeParse(formData.get("amount"));
  if (!debtId.success || !amount.success) return;

  await recordPersonalDebtPayment(debtId.data, amount.data);
  revalidateDebtViews();
}

export async function deletePersonalDebtAction(formData: FormData) {
  const debtId = uuidSchema.safeParse(formData.get("debtId"));
  if (!debtId.success) return;

  await deletePersonalDebt(debtId.data);
  revalidateDebtViews();
}
