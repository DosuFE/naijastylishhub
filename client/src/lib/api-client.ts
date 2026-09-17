import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";

import { ApiError, type PublishValidationIssue } from "./api-error";
import { env } from "./env";
import { refreshSessionTokens } from "./refresh-session";
import { tokenStore } from "./token-store";
import type { ApiErrorBody, ApiResponse } from "@/types/api";

export { ApiError } from "./api-error";

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL,
  timeout: 20_000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const originalRequest = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    const canRetry =
      status === 401 &&
      originalRequest &&
      !originalRequest._retried &&
      !originalRequest.url?.includes("/auth/");

    if (canRetry) {
      originalRequest._retried = true;

      try {
        const session = await refreshSessionTokens();
        originalRequest.headers.Authorization = `Bearer ${session.accessToken}`;

        return apiClient(originalRequest);
      } catch {
        tokenStore.clear();
        throw new ApiError("Your session has expired. Please sign in again.", 401);
      }
    }

    throw toApiError(error);
  },
);

function toApiError(error: AxiosError<ApiErrorBody>): ApiError {
  const body = error.response?.data;

  if (!body) {
    return new ApiError(
      error.code === "ECONNABORTED"
        ? "The request timed out. Please try again."
        : "Unable to reach NaijaStyleHub. Check your connection.",
      0,
    );
  }

  // The API returns an array of messages when class-validator rejects a DTO.
  const messages = Array.isArray(body.message) ? body.message : [body.message];
  const publishIssues = parsePublishIssues(body);

  return new ApiError(messages[0], body.statusCode, messages, publishIssues);
}

function parsePublishIssues(
  body: ApiErrorBody & { issues?: PublishValidationIssue[] },
): PublishValidationIssue[] {
  if (!Array.isArray(body.issues)) {
    return [];
  }

  return body.issues.filter(
    (issue): issue is PublishValidationIssue =>
      typeof issue?.field === "string" && typeof issue?.message === "string",
  );
}

/** Unwraps the `{ statusCode, message, data }` envelope down to `data`. */
export async function apiRequest<T>(
  config: Parameters<AxiosInstance["request"]>[0],
): Promise<T> {
  const response = await apiClient.request<ApiResponse<T>>(config);

  return response.data.data;
}
