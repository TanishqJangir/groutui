"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState, type ComponentProps, type CSSProperties } from "react";
import { CornerArrow } from "@/components/ui/sponsor-slot";
import { askToSponsor } from "./email";
import { MAX_NAME } from "./rules";
import styles from "./sponsor-page.module.css";

const TRACKING = -0.045;
// widthOf("Your brand"), with room for the caret.
const EMPTY = 5.35;
const tile = "flex cursor-text flex-col justify-between rounded-[3px] bg-muted px-5 text-left focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-foreground";

// How wide the text is at a font size of 1, in the font of the element.
function widthOf(text: string, element: Element) {
  const pen = document.createElement("canvas").getContext("2d")!;
  pen.font = `560 100px ${getComputedStyle(element).fontFamily}`;
  return pen.measureText(text).width / 100 + TRACKING * text.length;
}

function Field({ label, className, ...input }: { label: string } & ComponentProps<"input">) {
  return (
    <label className={`${tile} pt-3.5 pb-1.5 ${className}`}>
      <span className="text-[13px] leading-none text-muted-foreground">{label}</span>
      <input required className="h-10 w-full bg-transparent text-[17px] font-medium outline-none placeholder:text-muted-foreground" {...input} />
    </label>
  );
}

// The sponsor's box from the library pages, larger, and a form: the name is typed where it will stand.
export function SponsorForm() {
  const [brand, setBrand] = useState("");
  const [em, setEm] = useState(EMPTY);
  const [site, setSite] = useState("");
  const [email, setEmail] = useState("");
  const [answer, send, sending] = useActionState(askToSponsor, null);
  return (
    <form action={send}>
      {/* For bots, which fill in every field (see email.ts). */}
      <input name="leave-empty" aria-hidden tabIndex={-1} autoComplete="off" className="hidden" />
      <div className="grid gap-[3px] sm:grid-cols-[repeat(2,minmax(0,1fr))_9rem]">
        <label className={`${tile} group/name h-36 rounded-t-2xl pt-5 pb-3 sm:col-span-2 sm:h-44 sm:rounded-tr-[3px]`}>
          <span className="text-[15px] leading-none text-muted-foreground">Sponsor</span>
          <span className="@container grid items-end leading-[1.2] font-[560] tracking-[-0.045em]" style={{ "--em": brand ? em : EMPTY } as CSSProperties}>
            {!brand && (
              <span aria-hidden className={`${styles.fit} pointer-events-none col-start-1 row-start-1 whitespace-pre group-focus-within/name:opacity-35`}>
                Your brand
                <span className={`${styles.caret} ml-[0.08em] inline-block h-[0.74em] w-0.5 bg-current group-focus-within/name:hidden`} />
              </span>
            )}
            <input
              required
              pattern=".*\S.*"
              title="Your brand's name"
              aria-label="Brand name"
              name="brand"
              maxLength={MAX_NAME}
              autoComplete="organization"
              spellCheck={false}
              value={brand}
              onChange={({ target }) => {
                setBrand(target.value);
                setEm(widthOf(target.value, target));
              }}
              className={`${styles.fit} col-start-1 row-start-1 w-full min-w-0 bg-transparent outline-none`}
            />
          </span>
        </label>
        <Field
          label="Your site"
          name="site"
          type="url"
          autoComplete="url"
          placeholder="https://"
          value={site}
          onChange={(event) => setSite(event.target.value)}
          // So that "brand.com" is enough.
          onBlur={() => setSite((typed) => (/^\s*$|:\/\//.test(typed) ? typed : `https://${typed.trim()}`))}
          className="sm:rounded-bl-2xl"
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@brand.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button
          type="submit"
          disabled={sending || answer?.sent}
          className="group flex min-h-24 cursor-pointer flex-col justify-between rounded-[3px] rounded-b-2xl bg-primary p-5 text-left text-primary-foreground transition-colors duration-150 hover:bg-primary/88 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground disabled:cursor-default sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:rounded-l-[3px] sm:rounded-r-2xl"
        >
          <CornerArrow />
          <span className="text-[17px] leading-tight font-medium">{sending ? "Sending…" : answer?.sent ? "Email sent" : "Send email"}</span>
        </button>
      </div>
      <p role="alert" className="mx-auto max-w-[60ch] font-medium text-pretty not-empty:mt-5">{answer?.text}</p>
      {answer?.again && (
        <button
          type="submit"
          name="again"
          value={answer.again}
          disabled={sending}
          className="mt-4 h-11 cursor-pointer rounded-lg bg-foreground/8 px-5 text-[15px] font-medium transition-colors duration-150 hover:bg-foreground/14 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground disabled:cursor-wait"
        >
          {sending ? "Sending…" : "Continue anyway"}
        </button>
      )}
    </form>
  );
}

// For a brand that comes back from the checkout without having paid (app/sponsor/done).
export function Unpaid() {
  if (!useSearchParams().has("unpaid")) return null;
  return (
    <p role="status" className="mx-auto mb-6 max-w-[56ch] font-medium text-pretty">
      The payment has not come through, so your name is not up yet. If your bank is still working on it, wait for Dodo’s email. Otherwise, try again here.
    </p>
  );
}
