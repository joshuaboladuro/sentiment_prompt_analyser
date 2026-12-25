import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library only unmounts by itself when the test runner exposes globals, which this one does not.
afterEach(cleanup);
