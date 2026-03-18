import { createApiService } from "./apiClient";
import type { Project } from "@/types";

export const projectService = createApiService<Project>("projects");
