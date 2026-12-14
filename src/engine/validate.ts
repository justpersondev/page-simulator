/**
 * Checks a reference string before any algorithm runs.
 * These messages have no line number. The PageScript parser adds
 * "Line N:" when the same problem comes from a script.
 */

/** Long enough for the textbook strings, short enough that a pasted list cannot freeze the page. */
export const MAX_PAGE_COUNT = 100;

export class SimulationInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SimulationInputError";
  }
}

export function assertSimulationInput(
  pages: readonly number[],
  frameCount: number,
): void {
  if (!Number.isInteger(frameCount) || frameCount < 1 || frameCount > 10) {
    throw new SimulationInputError("Frame count must be between 1 and 10.");
  }

  if (pages.length === 0) {
    throw new SimulationInputError("Page sequence cannot be empty.");
  }

  if (pages.length > MAX_PAGE_COUNT) {
    throw new SimulationInputError(`A script can list at most ${MAX_PAGE_COUNT} pages.`);
  }

  for (const page of pages) {
    if (!Number.isInteger(page) || page < 0) {
      throw new SimulationInputError("Page values must be non-negative integers.");
    }
  }
}
