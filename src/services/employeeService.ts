import { createApiService } from "./apiClient";
import type { Employee } from "@/types";

export const employeeService = createApiService<Employee>("employees");
