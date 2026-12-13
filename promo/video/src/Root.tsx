import React from "react";
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";
import { CLIPS, END, SCENES, VO, WORDS } from "./words";

const { fontFamily } = loadFont();
const FPS = 30;
const INK = "#0b1d33";
const ACCENT = "#1f7a4d";
const PAPER = "#f4f1ea";

type Shot = { src: string; label: string; focus?: [number, number] };

// Screenshots per scene. Each scene splits its time evenly across its shots.
const SCENE_SHOTS: Record<string, Shot[]> = {
  panel: [
    { src: "panel-clean", label: "Issue panel · PAY-1 · all five attributes tested", focus: [0.42, 0.45] },
    { src: "panel-scope", label: "PAY-9 · evidence behind every tickmark", focus: [0.42, 0.5] },
  ],
  sod: [{ src: "panel-blocked", label: "PAY-14 · sign-off blocked: you moved it into progress", focus: [0.42, 0.5] }],
  signoff: [
    { src: "panel-signoff-typed", label: "PAY-13 · independent reviewer writes what they reviewed", focus: [0.42, 0.55] },
    { src: "panel-signoff-done", label: "Sealed into a SHA-256 hash-chained ledger", focus: [0.42, 0.5] },
  ],
  sample: [
    { src: "project-form", label: "Project page · population by JQL, risk level, seed", focus: [0.5, 0.4] },
    { src: "project-progress", label: "Seeded random sample, tested change by change", focus: [0.5, 0.5] },
  ],
  results: [
    { src: "project-results", label: "Tickmark table · population hash", focus: [0.5, 0.5] },
    { src: "project-exceptions", label: "Exceptions with their evidence", focus: [0.5, 0.5] },
  ],
  workpaper: [
    { src: "project-workpaper", label: "One click: workpaper filed as a Jira work item", focus: [0.5, 0.5] },
    { src: "workpaper-issue", label: "Query, seed, hash, tickmarks, exceptions", focus: [0.5, 0.4] },
  ],
  ledger: [{ src: "project-ledger", label: "Sign-off ledger · every seal re-verified", focus: [0.5, 0.45] }],
};

const sec = (s: number) => Math.round(s * FPS);

const Card: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = PAPER }) => (
  <AbsoluteFill style={{ background: bg, fontFamily, alignItems: "center", justifyContent: "center", padding: 120 }}>
    {children}
  </AbsoluteFill>
);

const FadeIn: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 200 } });
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>{children}</div>;
};

const Hook: React.FC = () => {
  const qs = ["Approved?", "By someone independent?", "Before release?", "After testing?"];
  return (
    <Card>
      <FadeIn>
        <div style={{ fontSize: 64, color: INK, fontWeight: 700, textAlign: "center" }}>
          Every quarter, an auditor asks your engineers for screenshots.
        </div>
      </FadeIn>
      <div style={{ display: "flex", gap: 28, marginTop: 70, flexWrap: "wrap", justifyContent: "center" }}>
        {qs.map((q, i) => (
          <FadeIn key={q} delay={sec(4.9) + i * 40}>
            <div style={{ fontSize: 40, padding: "18px 30px", borderRadius: 14, background: "white", color: INK, border: `3px solid ${INK}` }}>
              {q}
            </div>
          </FadeIn>
        ))}
      </div>
    </Card>
  );
};

const Mark: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x="4" y="4" width="92" height="92" rx="20" fill={ACCENT} />
    <path d="M26 52 L44 70 L76 32" stroke="white" strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Title: React.FC = () => (
  <Card bg={INK}>
    <FadeIn>
      <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
        <Mark size={140} />
        <div style={{ fontSize: 130, color: "white", fontWeight: 800, letterSpacing: -3 }}>Tickmark</div>
      </div>
    </FadeIn>
    <FadeIn delay={18}>
      <div style={{ fontSize: 46, color: "#cfe3d8", marginTop: 40, textAlign: "center" }}>
        SOX change-management testing that runs on live Jira history
      </div>
    </FadeIn>
  </Card>
);

const ShotView: React.FC<{ shot: Shot; dur: number }> = ({ shot, dur }) => {
  const frame = useCurrentFrame();
  const [fx, fy] = shot.focus ?? [0.5, 0.5];
  const scale = interpolate(frame, [0, dur], [1.0, 1.12], { extrapolateRight: "clamp" });
  const opacity = interpolate(frame, [0, 8, dur - 6, dur], [0, 1, 1, 0.85], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#dfe3e8", fontFamily }}>
      <AbsoluteFill style={{ padding: 40, paddingBottom: 150 }}>
        <div style={{ width: "100%", height: "100%", overflow: "hidden", borderRadius: 16, boxShadow: "0 20px 60px rgba(0,0,0,.25)", background: "white", opacity }}>
          <Img
            src={staticFile(`shots/${shot.src}.png`)}
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }}
          />
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 40, top: 60, background: INK, color: "white", fontSize: 30, padding: "12px 22px", borderRadius: 10, fontWeight: 600 }}>
        {shot.label}
      </div>
    </AbsoluteFill>
  );
};

const ShotScene: React.FC<{ shots: Shot[]; dur: number }> = ({ shots, dur }) => {
  const each = Math.floor(dur / shots.length);
  return (
    <AbsoluteFill>
      {shots.map((s, i) => (
        <Sequence key={s.src} from={i * each} durationInFrames={i === shots.length - 1 ? dur - i * each : each}>
          <ShotView shot={s} dur={i === shots.length - 1 ? dur - i * each : each} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const Agent: React.FC = () => {
  const tools = ["tickmark-test-change", "tickmark-run-sample", "tickmark-verify-ledger"];
  return (
    <Card>
      <FadeIn>
        <div style={{ fontSize: 40, color: ACCENT, fontWeight: 700 }}>ONE ENGINE, EVERY SURFACE</div>
      </FadeIn>
      <FadeIn delay={10}>
        <div style={{ fontSize: 60, color: INK, fontWeight: 700, marginTop: 20, textAlign: "center" }}>
          Rovo agent "Tickmark ITGC Auditor" + Atlassian MCP tools
        </div>
      </FadeIn>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 50 }}>
        {tools.map((t, i) => (
          <FadeIn key={t} delay={25 + i * 15}>
            <div style={{ fontFamily: "monospace", fontSize: 40, background: INK, color: "#9ff0c4", padding: "14px 30px", borderRadius: 12 }}>{t}</div>
          </FadeIn>
        ))}
      </div>
      <FadeIn delay={80}>
        <div style={{ fontSize: 44, color: INK, marginTop: 50, fontStyle: "italic" }}>"Is PAY-14 audit-ready?"</div>
      </FadeIn>
    </Card>
  );
};

const Close: React.FC = () => (
  <Card bg={INK}>
    <FadeIn>
      <div style={{ fontSize: 46, color: "#cfe3d8", textAlign: "center" }}>No backend · No egress · Built on Atlassian Forge</div>
    </FadeIn>
    <FadeIn delay={sec(4.3)}>
      <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 60 }}>
        <Mark size={110} />
        <div style={{ fontSize: 110, color: "white", fontWeight: 800 }}>Tickmark</div>
      </div>
      <div style={{ fontSize: 44, color: "white", marginTop: 26, textAlign: "center" }}>Audit-ready at the moment of change.</div>
    </FadeIn>
  </Card>
);

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const clip = CLIPS.find((c) => t >= c.at && t <= c.at + c.dur + 0.4);
  if (!clip) return null;
  const words = WORDS.filter((w) => w.s >= clip.at - 0.05 && w.s <= clip.at + clip.dur + 0.05);
  return (
    <div style={{ position: "absolute", bottom: 40, left: 0, right: 0, display: "flex", justifyContent: "center", fontFamily }}>
      <div style={{ maxWidth: 1600, background: "rgba(11,29,51,.88)", color: "white", fontSize: 38, padding: "14px 28px", borderRadius: 12, textAlign: "center", lineHeight: 1.3 }}>
        {words.map((w, i) => (
          <span key={i} style={{ color: t >= w.s ? "white" : "rgba(255,255,255,.45)" }}>
            {w.t}{" "}
          </span>
        ))}
      </div>
    </div>
  );
};

const ORDER = ["hook", "title", "panel", "sod", "signoff", "sample", "results", "workpaper", "ledger", "agent", "close"];

export const Tickmark: React.FC = () => {
  const total = sec(END);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {ORDER.map((name, i) => {
        const from = sec(SCENES[name]);
        const to = i + 1 < ORDER.length ? sec(SCENES[ORDER[i + 1]]) : total;
        const dur = Math.max(1, to - from);
        let body: React.ReactNode;
        if (name === "hook") body = <Hook />;
        else if (name === "title") body = <Title />;
        else if (name === "agent") body = <Agent />;
        else if (name === "close") body = <Close />;
        else body = <ShotScene shots={SCENE_SHOTS[name]} dur={dur} />;
        return (
          <Sequence key={name} from={from} durationInFrames={dur}>
            {body}
          </Sequence>
        );
      })}
      <Captions />
      <Sequence from={sec(0.4)}>
        <Audio src={staticFile(VO)} />
      </Sequence>
      <Audio src={staticFile("music.wav")} volume={0.1} loop />
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Tickmark" component={Tickmark} durationInFrames={sec(END)} fps={FPS} width={1920} height={1080} />
    {/* Devpost thumbnail (3:2), title card without captions */}
    <Composition id="Thumbnail" component={Title} durationInFrames={90} fps={FPS} width={1500} height={1000} />
  </>
);
