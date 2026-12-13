import { Share2 } from "lucide-react";
import { useRef, useState } from "react";
import { useToast } from "../context/ToastContext";
import { getEventShareData } from "../utils/share";

async function copyLink(url: string, button: HTMLButtonElement | null): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
    return;
  }

  const input = document.createElement("textarea");
  input.value = url;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  try {
    input.select();
    if (!document.execCommand("copy")) throw new Error("Copying the event link is not supported by this browser.");
  } finally {
    input.remove();
    button?.focus();
  }
}

export function ShareEventButton({ event }: { event: { name: string; description: string } }) {
  const toast = useToast();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [sharing, setSharing] = useState(false);

  async function shareEvent() {
    setSharing(true);
    try {
      const shareData = getEventShareData(event, window.location.href);
      if (typeof navigator.share === "function") {
        await navigator.share(shareData);
      } else {
        await copyLink(shareData.url, buttonRef.current);
        toast("success", "Event link copied to clipboard.");
      }
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      toast("error", reason instanceof Error ? reason.message : "The event could not be shared.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      className="btn-ghost w-full"
      onClick={() => void shareEvent()}
      disabled={sharing}
    >
      <Share2 size={16} aria-hidden /> {sharing ? "Sharing..." : "Share event"}
    </button>
  );
}
