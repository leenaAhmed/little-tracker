const OFFLINE = "That didn't work. Check your internet and try again."

const ERRORS: Record<string, string> = {
  no_group: 'No group has that code.',
  group_full: 'This group is full.',
  too_many_groups: 'You can be in up to 10 groups.',
  too_many_habits: 'A group can share up to 10 habits.',
}

/** Words for an error the server named; anything else is treated as a lost connection. */
export const explain = (e: unknown) => ERRORS[(e as { message?: string })?.message ?? ''] ?? OFFLINE
