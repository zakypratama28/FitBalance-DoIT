"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, type ButtonProps } from "@/components/ui/button";

type LogoutButtonProps = {
  label?: string;
  className?: string;
  variant?: ButtonProps["variant"];
};

export function LogoutButton({
  label = "Keluar",
  className,
  variant = "ghost",
}: LogoutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        router.replace("/masuk");
        router.refresh();
      }}
    >
      {pending ? "Keluar..." : label}
    </Button>
  );
}
