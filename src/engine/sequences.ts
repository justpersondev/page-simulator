/**
 * Reference strings from the lab brief.
 * Fault counts are intentionally not stored here. The tests assert them.
 */

/** Basic FIFO example, and the classic Belady string compared at 3 and 4 frames. */
export const BELADY_PAGES: readonly number[] = [
  1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5,
];

/** Algorithm-comparison example. Test case A uses 3 frames. */
export const COMPARISON_PAGES: readonly number[] = [
  7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1,
];
