"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
const Context = createContext({
  draftId: "",
  patient: "",
  pharmacist: "",
  remember: (_: string, _patient: string, _pharmacist: string) => {},
});
export function ContactProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState({draftId:"",patient:"",pharmacist:""});
  function remember(draftId:string,patient:string,pharmacist:string) {
    setContacts({draftId,patient,pharmacist});
  }
  return (
    <Context.Provider
      value={{ ...contacts, remember }}
    >
      {children}
    </Context.Provider>
  );
}
export const useContacts = () => useContext(Context);
