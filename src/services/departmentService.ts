import { createApiService } from "./apiClient";
import type { Department } from "@/types";

export const departmentService = createApiService<Department>("departments");
