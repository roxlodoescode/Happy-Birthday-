/** Shown if WebGL is unavailable — still a warm, complete birthday card */
import { Component, type ReactNode } from "react";
import { GREETINGS, PERSONAL_MESSAGE as message } from "../data/messages";
import { CssSnow, Ornament } from "./LoadingScreen";

export function Fallback() {
  return (
    <main className="fixed inset-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,#4a2f94_0%,#141848_45%,#060820_100%)] px-4 py-10 text-center text-cream">
      <CssSnow count={60} />
      <div className="relative mx-auto max-w-2xl">
        <div className="ornament-swing mx-auto w-fit">
          <Ornament className="h-40 w-28" />
        </div>
        <h1 className="font-display mt-6 text-4xl font-bold text-balance text-gold sm:text-5xl">{GREETINGS.birthday} 🎂</h1>
        <h2 className="font-display mt-4 text-2xl font-bold text-emerald-300 sm:text-4xl">{GREETINGS.christmas} 🎄</h2>
        <article className="paper mx-auto mt-8 rounded-3xl px-6 py-8 text-left text-[#3f2140] shadow-2xl sm:px-10">
          <p className="font-display text-xs font-bold tracking-[0.3em] text-[#c2185b] uppercase">{message.heading}</p>
          <p className="font-serif mt-4 text-2xl font-semibold">{message.greeting}</p>
          <div className="font-serif mt-4 space-y-4 text-lg leading-relaxed">
            {message.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p className="text-[#c2185b] italic">{message.closing}</p>
            <p className="text-right text-base italic">{message.signature}</p>
          </div>
        </article>
        <p className="font-serif mt-8 text-xl italic">Two celebrations. One extraordinary person.</p>
        <p className="mt-6 text-sm text-white/50">The 3D adventure needs WebGL — try the latest Chrome, Safari, Edge or Firefox.</p>
      </div>
    </main>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[experience] falling back to the 2D card:", error);
  }
  render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}
