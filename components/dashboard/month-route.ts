import {
  getGuatemalaMonthValue,
  isValidMonthValue,
} from "@/lib/datetime/guatemala";

export function getMonthFromSearchParams(searchParams: URLSearchParams) {
  const month = searchParams.get("month");

  return isValidMonthValue(month) ? month : null;
}

export function getCurrentMonthValue() {
  return getGuatemalaMonthValue();
}

export function withSelectedMonth(
  href: string,
  searchParams: URLSearchParams,
) {
  const month = getMonthFromSearchParams(searchParams) ?? getCurrentMonthValue();

  const [pathname, query = ""] = href.split("?");
  const nextSearchParams = new URLSearchParams(query);
  nextSearchParams.set("month", month);
  const nextQuery = nextSearchParams.toString();

  return `${pathname}?${nextQuery}`;
}
