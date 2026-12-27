"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function DataPrivacyPanel() {
  const router = useRouter();
  const [dataOpen, setDataOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [deletingData, setDeletingData] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function handleDeleteData() {
    setDeletingData(true);
    try {
      const response = await fetch("/api/account/data", { method: "DELETE" });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        toast.error(data.error ?? "We could not delete your data.");
        return;
      }

      toast.success("Study data deleted");
      setDataOpen(false);
      router.refresh();
    } catch {
      toast.error("We could not delete your data. Check your connection.");
    } finally {
      setDeletingData(false);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      const response = await fetch("/api/account", { method: "DELETE" });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        toast.error(data.error ?? "We could not delete your account.");
        return;
      }

      try {
        await authClient.signOut();
      } catch {
        // The session is already removed with the account.
      }
      toast.success("Account deleted");
      setAccountOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      toast.error("We could not delete your account. Check your connection.");
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-5">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <ShieldAlert className="size-5 text-primary" aria-hidden="true" />
            Data &amp; privacy
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your grade, board, materials, worksheets and progress are stored
            with your account. You can delete them whenever you want.
          </p>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4">
          <div>
            <p className="text-sm font-medium">Delete study data</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Permanently removes your uploaded material, worksheets, recorded
              progress and grade/board. Your sign-in account stays.
            </p>
          </div>
          <AlertDialog
            open={dataOpen}
            onOpenChange={(next) => !deletingData && setDataOpen(next)}
          >
            <AlertDialogTrigger asChild>
              <Button type="button" variant="outline" size="sm">
                <Trash2 className="text-destructive" aria-hidden="true" />
                Delete study data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent size="sm">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete all study data?</AlertDialogTitle>
                <AlertDialogDescription>
                  Every material, worksheet, attempt and score, plus your grade
                  and board, will be permanently deleted. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deletingData}>
                  Cancel
                </AlertDialogCancel>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void handleDeleteData()}
                  disabled={deletingData}
                >
                  {deletingData ? (
                    <>
                      <Loader2 className="animate-spin" aria-hidden="true" />
                      Deleting…
                    </>
                  ) : (
                    "Delete study data"
                  )}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-destructive/40 p-4">
          <div>
            <p className="text-sm font-medium text-destructive">
              Delete my account
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Permanently removes your account and everything linked to it,
              including materials, worksheets and progress. You will be signed
              out.
            </p>
          </div>
          <AlertDialog
            open={accountOpen}
            onOpenChange={(next) => !deletingAccount && setAccountOpen(next)}
          >
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive" size="sm">
                <Trash2 aria-hidden="true" />
                Delete account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent size="sm">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your account and all study data will be permanently deleted.
                  This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deletingAccount}>
                  Cancel
                </AlertDialogCancel>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void handleDeleteAccount()}
                  disabled={deletingAccount}
                >
                  {deletingAccount ? (
                    <>
                      <Loader2 className="animate-spin" aria-hidden="true" />
                      Deleting…
                    </>
                  ) : (
                    "Delete account"
                  )}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}
