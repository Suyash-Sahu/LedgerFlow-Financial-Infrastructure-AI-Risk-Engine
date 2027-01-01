import "server-only";
import { parseConfig } from "./config";

export const config = parseConfig(process.env);
