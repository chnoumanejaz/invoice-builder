"use client";

import { useState } from "react";
import { ArrowRight, Download, LoaderCircle, ShieldCheck } from "lucide-react";
import { MIN_PASSWORD_LENGTH } from "@/lib/crypto";
import { downloadBlob } from "@/lib/download";
import { createPassword, eraseEverything, unlock, useVault, type VaultStatus } from "@/lib/vault";
import { Logo } from "./Logo";
import { Button, PasswordField, TextField, cx } from "./ui/controls";
import { Dialog } from "./ui/Dialog";

export function LockScreen({ status }: { status: Exclude<VaultStatus, "open" | "loading"> }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main className="flex flex-col px-6 pb-10 pt-[max(2rem,env(safe-area-inset-top))] sm:px-10">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="font-semibold tracking-tight">Invoice Builder</span>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="animate-rise">
            {status === "setup" && <CreatePassword />}
            {status === "locked" && <Unlock />}
            {status === "damaged" && <Damaged />}
            {status === "unsupported" && (
              <Intro title="Open this site over https">
                Your browser only allows encryption on secure pages, and the app will not store your
                invoices without it.
              </Intro>
            )}
          </div>
        </div>
      </main>
      <Artwork />
    </div>
  );
}

function Intro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mb-7 mt-2 text-pretty text-muted">{children}</p>
    </>
  );
}

function SubmitButton({ isBusy, children }: { isBusy: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" size="lg" disabled={isBusy} className="w-full">
      {children}
      {isBusy ? (
        <LoaderCircle className="size-5 animate-spin" aria-label="Working" />
      ) : (
        <ArrowRight className="size-5" aria-hidden />
      )}
    </Button>
  );
}

/** Password managers need a username to file the password under. */
const ManagerUsername = () => (
  <input
    type="text"
    autoComplete="username"
    defaultValue="Invoice Builder"
    tabIndex={-1}
    aria-hidden
    className="hidden"
  />
);

function CreatePassword() {
  const hasExistingData = useVault((s) => s.hasExistingData);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const tooShort = password.length < MIN_PASSWORD_LENGTH;
  const differs = password !== repeat;

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (tooShort || differs) {
          setShowErrors(true);
          return;
        }
        setIsBusy(true);
        try {
          await createPassword(password);
        } catch (error) {
          console.error(error);
          setFailure("The password could not be saved. Your data was not changed. Try again.");
          setIsBusy(false);
        }
      }}
    >
      <Intro title="Create your password">
        {hasExistingData
          ? "Your saved invoices and clients are still here. This password encrypts them, and you will need it each time you open the app."
          : "It encrypts everything you save here, and you will need it each time you open the app."}
      </Intro>
      <div className="grid gap-4">
        <ManagerUsername />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters. Longer is much harder to guess.`}
          value={password}
          onValue={setPassword}
          error={
            showErrors && tooShort ? `Use at least ${MIN_PASSWORD_LENGTH} characters` : undefined
          }
          autoFocus
        />
        <PasswordField
          label="Repeat password"
          autoComplete="new-password"
          value={repeat}
          onValue={setRepeat}
          error={showErrors && !tooShort && differs ? "The passwords do not match" : undefined}
        />
        {failure && (
          <p role="alert" className="text-sm text-danger">
            {failure}
          </p>
        )}
        <SubmitButton isBusy={isBusy}>{isBusy ? "Encrypting" : "Save password"}</SubmitButton>
      </div>
      <p className="mt-5 flex gap-2.5 text-sm text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        Nobody can reset this password, so write it down somewhere safe.
      </p>
    </form>
  );
}

function Unlock() {
  const [password, setPassword] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [isWrong, setIsWrong] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isErasing, setIsErasing] = useState(false);

  return (
    <>
      <form
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (!password || isBusy) return;
          setIsBusy(true);
          const isOpen = await unlock(password);
          if (isOpen) return;
          setIsBusy(false);
          setIsWrong(true);
          setAttempts((count) => count + 1);
          setPassword("");
        }}
      >
        <Intro title="Welcome back">Enter your password to open your invoices.</Intro>
        {/* A new key replays the shake on every wrong attempt. */}
        <div key={attempts} className={cx("grid gap-4", isWrong && "animate-shake")}>
          <ManagerUsername />
          <PasswordField
            label="Password"
            autoComplete="current-password"
            value={password}
            onValue={(value) => {
              setPassword(value);
              setIsWrong(false);
            }}
            error={isWrong ? "That password is not right" : undefined}
            autoFocus
          />
          <SubmitButton isBusy={isBusy}>{isBusy ? "Opening" : "Unlock"}</SubmitButton>
        </div>
      </form>
      <button
        type="button"
        className="mt-5 text-sm text-muted underline underline-offset-4 hover:text-ink"
        onClick={() => setIsErasing(true)}
      >
        Forgot your password?
      </button>
      {isErasing && <EraseDialog onClose={() => setIsErasing(false)} />}
    </>
  );
}

function EraseDialog({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState("");
  return (
    <Dialog title="Forgot your password?" onClose={onClose}>
      <div className="grid gap-4 text-sm">
        <p>
          Your data is encrypted with it, so it cannot be reset or recovered. You can erase
          everything in this browser, create a new password, and then restore a backup file from
          Settings if you have one.
        </p>
        <TextField
          label="Type ERASE to confirm"
          value={text}
          onValue={setText}
          autoComplete="off"
          autoCapitalize="characters"
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Keep my data
          </Button>
          <Button
            variant="danger"
            disabled={text.trim().toUpperCase() !== "ERASE"}
            onClick={eraseEverything}
          >
            Erase everything
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function Damaged() {
  const text = useVault((s) => s.damagedText);
  const [isErasing, setIsErasing] = useState(false);
  return (
    <>
      <Intro title="Your data could not be read">
        Nothing has been changed or deleted. Download a copy first, so it can be repaired, before
        starting over.
      </Intro>
      <div className="grid gap-3">
        <Button
          size="lg"
          onClick={() =>
            downloadBlob(
              new Blob([text], { type: "application/json" }),
              "invoice-builder-unreadable.json",
            )
          }
        >
          <Download className="size-5" aria-hidden />
          Download a copy
        </Button>
        <Button variant="dangerGhost" size="lg" onClick={() => setIsErasing(true)}>
          Start over
        </Button>
      </div>
      {isErasing && (
        <Dialog title="Start over?" onClose={() => setIsErasing(false)}>
          <p className="mb-5 text-sm">
            This deletes the unreadable data from this browser. Make sure you have downloaded a
            copy.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsErasing(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={eraseEverything}>
              Delete and start over
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

/** A sealed invoice: the content is there, but only as unreadable blocks. */
function Artwork() {
  const rows = [
    ["w-32", "w-14"],
    ["w-44", "w-16"],
    ["w-24", "w-12"],
  ];
  return (
    <div
      aria-hidden
      className="relative hidden items-center justify-center overflow-hidden bg-hero lg:flex"
    >
      <div className="w-96 rotate-[-4deg] rounded-3xl bg-white p-8 shadow-float">
        <div className="mb-12 flex items-start justify-between">
          <div className="h-4 w-28 rounded-full bg-[#12382a]" />
          <div className="grid justify-items-end gap-2.5">
            <div className="h-6 w-32 rounded-full bg-[#12382a]" />
            <div className="h-2.5 w-20 rounded-full bg-[#cfdbd3]" />
          </div>
        </div>
        <div className="mb-4 h-9 rounded-xl bg-[#b6f36b]" />
        {rows.map(([name, price]) => (
          <div
            key={name}
            className="flex items-center justify-between border-b border-[#e4ebe6] py-4"
          >
            <div className={`h-3 rounded-full bg-[#cfdbd3] ${name}`} />
            <div className={`h-3 rounded-full bg-[#9db3a6] ${price}`} />
          </div>
        ))}
        <div className="mt-6 flex justify-end">
          <div className="h-8 w-36 rounded-xl bg-[#12382a]" />
        </div>
      </div>
      <div className="absolute flex size-24 items-center justify-center rounded-[2rem] bg-lime text-on-lime shadow-float">
        <ShieldCheck className="size-11" strokeWidth={1.75} />
      </div>
    </div>
  );
}
