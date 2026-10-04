"use client";

import { useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Select } from "@/components/ui/Field";

export function AuditFilters({
  users,
  groups,
  user,
  activity,
}: {
  users: { id: string; name: string }[];
  groups: { value: string; label: string }[];
  user: string;
  activity: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
      <Select value={user} onChange={(e) => setParam("user", e.target.value)} aria-label="Employee">
        <option value="">All employees</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </Select>
      <Select
        value={activity}
        onChange={(e) => setParam("activity", e.target.value)}
        aria-label="Activity"
      >
        <option value="">All activity</option>
        {groups.map((g) => (
          <option key={g.value} value={g.value}>
            {g.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
