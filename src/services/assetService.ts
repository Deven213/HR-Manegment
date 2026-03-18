import { createApiService } from "./apiClient";
import type { Asset } from "@/types";

export const assetService = createApiService<Asset>("assets");
