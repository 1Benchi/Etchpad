import React from "react";
import { AppShell } from "@/components/app/AppShell";

export default function Web3AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
