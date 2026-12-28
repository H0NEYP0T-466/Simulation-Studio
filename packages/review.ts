import rows from "./review.json";
import type { Scene } from "./core";

// Keep the hundreds of optional recipe combinations out of each consumer's
// inferred spread types. The API contract tests validate the rows at runtime.
export type Recipe = {
  files: string[];
  template: string;
  observation: string;
  settings?: Partial<Scene>;
  presentation?: Partial<Scene>;
};
const review: Recipe[] = rows;
export default review;
