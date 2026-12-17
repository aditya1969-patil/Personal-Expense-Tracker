import React, { useEffect, useState } from "react";
import { Alert, Button } from "react-bootstrap";
import { pendingCount, subscribeOutbox } from "../../utils/outbox";

const DISMISS_KEY = "spendora_install_dismissed";

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

// "Install App" banner: Chrome/Android fire beforeinstallprompt; iOS Safari
// has no prompt, so show Share -> Add to Home Screen instructions instead.
// Dismissal is remembered.
export const InstallPrompt = () => {
  const [deferred, setDeferred] = useState(null);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === "1"
  );

  useEffect(() => {
    if (isStandalone() || dismissed) return undefined;
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    if (isIos()) setShowIosHelp(true);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [dismissed]);

  if (dismissed || isStandalone()) return null;
  if (!deferred && !showIosHelp) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };
  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => null);
    setDeferred(null);
    dismiss();
  };

  return (
    <Alert
      variant="info"
      dismissible
      onClose={dismiss}
      className="mx-3 mt-2 mb-0 d-flex align-items-center justify-content-between gap-2"
    >
      <span>
        {deferred
          ? "Install Spendora on your phone for quick daily entries."
          : "Install Spendora: tap Share, then \"Add to Home Screen\"."}
      </span>
      {deferred && (
        <Button size="sm" variant="primary" onClick={install}>
          Install App
        </Button>
      )}
    </Alert>
  );
};

// Offline / pending-sync banner: visible when offline or entries are queued.
export const OfflineBanner = () => {
  const [online, setOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState(() => pendingCount());

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    const unsubscribe = subscribeOutbox((queue) => setPending(queue.length));
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      unsubscribe();
    };
  }, []);

  if (online && pending === 0) return null;
  return (
    <Alert variant="warning" className="mx-3 mt-2 mb-0 py-2">
      {!online && "You are offline. Entries you add will sync when you are back online. "}
      {pending > 0 &&
        `${pending} ${pending === 1 ? "entry" : "entries"} pending sync.`}
    </Alert>
  );
};
