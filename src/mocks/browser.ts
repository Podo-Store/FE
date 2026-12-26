import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";
import { userHandlers } from "./userHandlers";

export const worker = setupWorker(...handlers, ...userHandlers);
