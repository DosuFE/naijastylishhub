import { cn } from "@/lib/utils";

export function AdminInlineFeedback({
  tone,
  message,
  className,
}: {
  tone: "success" | "error";
  message: string;
  className?: string;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-3 py-2 text-sm",
        tone === "success"
          ? "border-success/30 bg-success-soft text-success"
          : "border-destructive/30 bg-destructive-soft text-destructive",
        className,
      )}
    >
      {message}
    </p>
  );
}
