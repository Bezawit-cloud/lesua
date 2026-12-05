import { useEffect, useMemo, useRef, useState } from "react";
import { buildRequest, seedRequests } from "./requests";

const KEY = "leswa-ivr-requests-v1";

export function loadState() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.requests)) return { requests: parsed.requests };
    }
  } catch {
    /* ignore unreadable storage */
  }
  return { requests: seedRequests() };
}

function saveState(state) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore storage limits */
  }
}

/**
 * The IVR and the admin dashboard read the same request queue, which stands
 * in for the shared Lesua backend. Requests persist in this browser only.
 */
export function useStore() {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    saveState(state);
  }, [state]);

  const api = useMemo(
    () => ({
      requests: state.requests,

      createRequest(draft) {
        const request = buildRequest(draft, stateRef.current.requests);
        setState((prev) => ({ ...prev, requests: [request, ...prev.requests] }));
        return request;
      },

      getRequest(code) {
        return stateRef.current.requests.find((r) => r.referenceCode === code) || null;
      },

      verify(code, access) {
        return (
          stateRef.current.requests.find(
            (r) => r.referenceCode === code && r.accessCode === access
          ) || null
        );
      },

      updateRequest(code, patch, note, by = "Caller (IVR)") {
        const requests = stateRef.current.requests;
        const existing = requests.find((r) => r.referenceCode === code);
        if (!existing) return null;
        const now = new Date().toISOString();
        const updated = {
          ...existing,
          ...patch,
          lastStatusUpdatedAt: now,
          history: [
            ...existing.history,
            { status: patch.requestStatus || existing.requestStatus, at: now, by, note },
          ],
        };
        setState((prev) => ({
          ...prev,
          requests: prev.requests.map((r) => (r.referenceCode === code ? updated : r)),
        }));
        return updated;
      },

      withdrawRequest(code) {
        return this.updateRequest(
          code,
          { requestStatus: "CANCELLED" },
          "Caller withdrew the request at the progress check."
        );
      },

      resetDemo() {
        setState({ requests: seedRequests() });
      },
    }),
    [state]
  );

  return [state, api];
}
