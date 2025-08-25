import * as React from "react";
import { cn } from "@/components/ui/utils";

export function Alert({ className, variant = "default", ...props }: React.HTMLAttributes<HTMLDivElement> & { variant?: "default" | "destructive" }) {
  const base = "relative w-full rounded-lg border p-4";
  const variants: Record<string, string> = {
    default: "bg-card text-card-foreground border-border",
    destructive: "border-destructive/50 text-destructive-foreground bg-destructive/10",
  };
  return <div role="alert" className={cn(base, variants[variant], className)} {...props} />;
}

export function AlertTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h5 className={cn("mb-1 font-medium leading-none tracking-tight", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <div className={cn("text-sm [&_p]:leading-relaxed", className)} {...props} />;
}

