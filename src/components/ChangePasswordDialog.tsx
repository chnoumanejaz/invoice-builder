"use client";

import { useState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/crypto";
import { changePassword } from "@/lib/vault";
import { Button, PasswordField } from "./ui/controls";
import { Dialog } from "./ui/Dialog";
import { toast } from "./ui/toast";

export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; repeat?: string }>({});
  const [isBusy, setIsBusy] = useState(false);

  const submit = async () => {
    if (next.length < MIN_PASSWORD_LENGTH) {
      setErrors({ next: `Use at least ${MIN_PASSWORD_LENGTH} characters` });
      return;
    }
    if (next !== repeat) {
      setErrors({ repeat: "The passwords do not match" });
      return;
    }
    setErrors({});
    setIsBusy(true);
    try {
      if (await changePassword(current, next)) {
        toast("Password changed.");
        onClose();
        return;
      }
      setErrors({ current: "That password is not right" });
    } catch (error) {
      console.error(error);
      toast("The password could not be changed. Your old one still works.", { tone: "error" });
    }
    setIsBusy(false);
  };

  return (
    <Dialog title="Change password" onClose={onClose}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isBusy) void submit();
        }}
      >
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          value={current}
          onValue={setCurrent}
          error={errors.current}
          autoFocus
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters. Longer is much harder to guess.`}
          value={next}
          onValue={setNext}
          error={errors.next}
        />
        <PasswordField
          label="Repeat new password"
          autoComplete="new-password"
          value={repeat}
          onValue={setRepeat}
          error={errors.repeat}
        />
        <div className="mt-1 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isBusy}>
            {isBusy ? "Changing" : "Change password"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
