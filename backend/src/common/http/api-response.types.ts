export type ApiResponseMeta = {
  timestamp: string;
  path: string;
  method: string;
  requestId: string;
};

export type ApiSuccessResponse<TData> = {
  success: true;
  data: TData;
  meta: ApiResponseMeta;
};

export type ApiErrorResponse = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: ApiResponseMeta;
};

