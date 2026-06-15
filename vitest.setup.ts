import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";

// Each test starts from a clean localStorage so persistence tests don't leak.
afterEach(() => {
  localStorage.clear();
});
