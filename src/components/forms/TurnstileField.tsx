"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { forwardRef } from "react";
import { useResolvedTheme } from "@/components/theme/useTheme";
import { TURNSTILE_SITE_KEY } from "@/lib/public-env";
import { cn } from "@/lib/utils";

/**
 * Verifica anti-bot Cloudflare Turnstile.
 * Il token ottenuto qui viene SEMPRE riverificato lato server
 * (siteverify) prima di accettare il modulo.
 */
export const TurnstileField = forwardRef<TurnstileInstance | undefined, { onToken: (t: string | null) => void; className?: string; action?: string }>(
  function TurnstileField({ onToken, className, action }, ref) {
    const theme = useResolvedTheme();
    return (
      <div className={cn("min-h-[65px]", className)}>
        <Turnstile
          ref={ref}
          siteKey={TURNSTILE_SITE_KEY}
          options={{ theme, size: "flexible", language: "it", action, refreshExpired: "auto" }}
          onSuccess={(t) => onToken(t)}
          onExpire={() => onToken(null)}
          onError={() => onToken(null)}
        />
      </div>
    );
  }
);
