import { createApiService } from "./apiClient";
import type { Task } from "@/types";

export const taskService = createApiService<Task>("tasks");
