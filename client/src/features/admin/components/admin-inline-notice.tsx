import { cn } from "@/lib/utils";

export function AdminInlineNotice({
  variant,
  message,
  className,
}: {
  variant: "success" | "error" | "info";
  message: string;
  className?: string;
}) {
  return (
    <p
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-3 py-2 text-sm",
        variant === "success" &&
          "border-success/30 bg-success-soft text-success",
        variant === "error" &&
          "border-destructive/30 bg-destructive-soft text-destructive",
        variant === "info" &&
          "border-border bg-secondary/40 text-muted-foreground",
        className,
      )}
    >
      {message}
    </p>
  );
}
