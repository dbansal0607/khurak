"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

const Context = createContext({
  draftId: "",
  patient: "",
  pharmacist: "",
  remember: (_: string, _patient: string, _pharmacist: string) => {},
  forDraft: (_draftId: string) => ({ patient: "", pharmacist: "" }),
});

const STORAGE_PREFIX = "khurak.contacts.";

export function ContactProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState({
    draftId: "",
    patient: "",
    pharmacist: "",
  });

  function remember(draftId: string, patient: string, pharmacist: string) {
    setContacts({ draftId, patient, pharmacist });
    if (!draftId) return;
    try {
      sessionStorage.setItem(
        STORAGE_PREFIX + draftId,
        JSON.stringify({ patient, pharmacist }),
      );
    } catch {
      /* Storage is optional. */
    }
  }

  function forDraft(draftId: string) {
    if (contacts.draftId === draftId) {
      return { patient: contacts.patient, pharmacist: contacts.pharmacist };
    }
    if (!draftId || typeof window === "undefined") {
      return { patient: "", pharmacist: "" };
    }
    try {
      const raw = sessionStorage.getItem(STORAGE_PREFIX + draftId);
      if (!raw) return { patient: "", pharmacist: "" };
      const parsed = JSON.parse(raw) as {
        patient?: string;
        pharmacist?: string;
      };
      return {
        patient: parsed.patient || "",
        pharmacist: parsed.pharmacist || "",
      };
    } catch {
      return { patient: "", pharmacist: "" };
    }
  }

  return (
    <Context.Provider value={{ ...contacts, remember, forDraft }}>
      {children}
    </Context.Provider>
  );
}
export const useContacts = () => useContext(Context);
