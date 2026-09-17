export interface PublishValidationIssue {
  field: string;
  message: string;
}

/** Normalised error thrown to callers, so UI code never touches Axios types. */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly fieldErrors: string[];
  readonly publishIssues: PublishValidationIssue[];

  constructor(
    message: string,
    statusCode: number,
    fieldErrors: string[] = [],
    publishIssues: PublishValidationIssue[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
    this.publishIssues = publishIssues;
  }
}
