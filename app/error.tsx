"use client";
import { Unavailable } from "@/components/Unavailable";
export default function ErrorPage({reset}: {reset:()=>void}) {
  return <Unavailable retry={reset}/>;
}
