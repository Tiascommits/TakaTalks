import { requestErrorMessage } from "@/lib/tracker/request-error";

/** What an admin form shows for an error from postForErrorCode. The admin routes' own messages are already readable. */
export function adminErrorMessage(code: string): string {
  switch (code) {
    case "too_many_requests":
      return "Too many tries. Wait 15 minutes, then try again.";
    case "offline":
      return requestErrorMessage(null).en;
    case "failed":
      return "Something went wrong on our side. Try again in a few minutes.";
    default:
      return code;
  }
}
