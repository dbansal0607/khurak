"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import type { Language } from "@/lib/language";
import { narration, type AudioState, type CloudDose } from "@/lib/narration";
import { speechLabel, type SpeechLabel } from "@/lib/speech-copy";

export { DictateButton } from "./DictateButton";

type Props = {lines: string[]; language?: Language; label?: string; cloud?: CloudDose};
export function Listen({lines, label, language="hi", cloud}: Props) {
  const owner = useRef(Symbol());
  const [state,setState] = useState<AudioState>({phase:"idle"});
  const text = (key: SpeechLabel) => speechLabel(key,language);
  // A patient journal update rebuilds the lines array. Only stop when its actual content changes.
  const content = JSON.stringify(lines);
  useEffect(() => {
    const id = owner.current;
    setState({phase:"idle"});
    window.speechSynthesis?.getVoices();
    return () => narration.stop(id,false);
  }, [content,language]);
  const active = state.phase==="playing" || state.phase==="paused" || state.phase==="loading";
  return <span className="listen-wrap">
    {active ? <>
      {state.phase==="loading" && <small role="status">{text("loading")}</small>}
      {(state.phase==="playing" || state.phase==="paused") && state.canPause && <button type="button" className="listen" onClick={()=>{
        if (state.phase==="paused") narration.resume(owner.current);
        else narration.pause(owner.current);
      }}>
        {state.phase==="paused"?<Play size={18}/>:<Pause size={18}/>} {text(state.phase==="paused"?"resume":"pause")}
      </button>}
      <button type="button" className="listen" onClick={()=>narration.stop(owner.current)}><Square size={18}/> {text("stop")}</button>
    </> : <button type="button" className="listen" disabled={!lines.length} onClick={()=>narration.speak(owner.current,lines,language,setState)}>
      <Volume2 size={20}/> {label ?? text("listen")}
    </button>}
    {state.phase==="error" && <>
      <small role="status">{text(state.problem)}</small>
      {cloud && <button type="button" className="secondary" onClick={()=>void narration.cloud(owner.current,cloud,setState)}>{text("cloudListen")}</button>}
    </>}
  </span>;
}
