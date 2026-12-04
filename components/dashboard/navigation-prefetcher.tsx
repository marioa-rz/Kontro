"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  getCurrentMonthValue,
  getMonthFromSearchParams,
  withSelectedMonth,
} from "@/components/dashboard/month-route";

export const sidebarRoutes = [
  "/dashboard",
  "/transactions",
  "/categories",
  "/budgets",
  "/payments",
  "/debts",
  "/reports",
  "/goals",
  "/settings",
];

function getPrefetchTargets(pathname: string, searchParams: URLSearchParams) {
  return sidebarRoutes
    .filter((route) => route !== pathname)
    .map((route) => withSelectedMonth(route, searchParams));
}

function useMonthQueryParamSync({
  pathname,
  router,
  searchParams,
}: {
  pathname: string;
  router: ReturnType<typeof useRouter>;
  searchParams: URLSearchParams;
}) {
  useEffect(() => {
    if (getMonthFromSearchParams(searchParams)) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams.toString());
    nextSearchParams.set("month", getCurrentMonthValue());
    router.replace(`${pathname}?${nextSearchParams.toString()}`, {
      scroll: false,
    });
  }, [pathname, router, searchParams]);
}

function usePrefetchSidebarRoutes({
  pathname,
  router,
  searchParams,
}: {
  pathname: string;
  router: ReturnType<typeof useRouter>;
  searchParams: URLSearchParams;
}) {
  const prefetched = useRef<Set<string>>(new Set());

  useEffect(() => {
    let idleId: number | null = null;
    let timeoutId: number | null = null;
    let fallbackId: number | null = null;

    const prefetchRoutes = () => {
      for (const route of getPrefetchTargets(pathname, searchParams)) {
        if (!prefetched.current.has(route)) {
          prefetched.current.add(route);
          try {
            router.prefetch(route);
          } catch {}
        }
      }
    };

    const startPrefetch = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(prefetchRoutes);
      } else {
        timeoutId = window.setTimeout(prefetchRoutes, 300);
      }
    };

    if (document.readyState === "complete") {
      startPrefetch();
      return () => {
        if (idleId !== null && typeof window.cancelIdleCallback === "function") {
          window.cancelIdleCallback(idleId);
        }
        if (timeoutId !== null) window.clearTimeout(timeoutId);
      };
    }

    const onLoad = () => startPrefetch();
    window.addEventListener("load", onLoad, { once: true });
    fallbackId = window.setTimeout(startPrefetch, 1000);

    return () => {
      window.removeEventListener("load", onLoad);
      if (fallbackId !== null) window.clearTimeout(fallbackId);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
  }, [pathname, router, searchParams]);
}

export function NavigationPrefetcher() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useMonthQueryParamSync({ pathname, router, searchParams });
  usePrefetchSidebarRoutes({ pathname, router, searchParams });

  return null;
}
