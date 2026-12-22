"""
Generate 18 crisp 848x596 WebP editorial plates for Chapter 4 (#folio) of Ragini V S's
Moonlit Meadow storybook portfolio:
  - PHANTOM (phantom-1..6.webp)
  - Indoor Localization UWB (uwb-1..6.webp)
  - VibeGuard YC26 Stackverse (vibeguard-1..6.webp)
All content strictly matches Ragini's resume PDF and the VibeGuard v2.2 briefing PDF.
"""
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Circle, FancyArrowPatch

OUT = Path(__file__).parent / "public" / "art" / "works"
OUT.mkdir(parents=True, exist_ok=True)

NIGHT = "#08102A"
PANEL = "#121E45"
PANEL2 = "#192858"
EDGE = "#2C3E73"
MOON = "#F5ECDD"
MUTED = "#9FB0D4"
LANTERN = "#FFC46B"
ALLOW = "#59C08A"
DETECT = "#4AA5E6"
HOLD = "#F5C53C"
BLOCK = "#F0626C"


def new_fig(kicker: str, title: str, tag: str = ""):
    fig = plt.figure(figsize=(8.48, 5.96), dpi=100, facecolor=NIGHT)
    ax = fig.add_axes([0, 0, 1, 1], facecolor=NIGHT)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 70)
    ax.axis("off")

    # Subtle starfield specks for Moonlit Meadow cohesion
    rng = np.random.default_rng(abs(hash(title)) % 10000)
    sx, sy = rng.uniform(2, 98, 28), rng.uniform(48, 68, 28)
    ax.scatter(sx, sy, s=rng.uniform(3, 14, 28), c=MOON, alpha=rng.uniform(0.08, 0.28, 28), zorder=0)

    # Outer frame accent
    ax.add_patch(FancyBboxPatch((2.2, 2.2), 95.6, 65.6, boxstyle="round,pad=0.3,rounding_size=2.2",
                                linewidth=1.2, edgecolor=EDGE, facecolor="none"))
    # Top band
    ax.text(6, 62.6, kicker.upper(), color=LANTERN, fontsize=10, fontweight="bold", family="DejaVu Sans")
    if tag:
        ax.add_patch(FancyBboxPatch((72, 60.6), 22, 4.4, boxstyle="round,pad=0.2,rounding_size=1.8",
                                    facecolor=PANEL2, edgecolor=EDGE, linewidth=0.9))
        ax.text(83, 62.8, tag, color=MOON, fontsize=9, ha="center", va="center", fontweight="bold")
    ax.text(6, 56.2, title, color=MOON, fontsize=22, fontweight="bold", family="DejaVu Serif")
    ax.plot([6, 94], [52.6, 52.6], color=EDGE, lw=1.0)
    return fig, ax


def box(ax, x, y, w, h, title, body="", accent=LANTERN, fc=PANEL, title_size=11.5, body_size=9.2):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.3,rounding_size=1.6",
                                facecolor=fc, edgecolor=EDGE, linewidth=1.0))
    ax.add_patch(FancyBboxPatch((x, y + h - 1.1), w, 1.1, boxstyle="round,pad=0.05,rounding_size=0.6",
                                facecolor=accent, edgecolor="none"))
    ax.text(x + w / 2, y + h - 4.2, title, color=MOON, fontsize=title_size,
            fontweight="bold", ha="center", va="center")
    if body:
        ax.text(x + w / 2, y + (h - 5.5) / 2, body, color=MUTED, fontsize=body_size,
                ha="center", va="center", linespacing=1.35)


def arrow(ax, x1, y1, x2, y2, color=LANTERN):
    ax.add_patch(FancyArrowPatch((x1, y1), (x2, y2), arrowstyle="-|>", mutation_scale=13,
                                 linewidth=1.5, color=color))


def save(fig, name: str):
    path = OUT / name
    fig.savefig(path, dpi=100, facecolor=NIGHT, format="webp", pil_kwargs={"quality": 90})
    plt.close(fig)


# ===================== PHANTOM (6 plates) =====================
def make_phantom():
    # 1. Pipeline
    fig, ax = new_fig("PHANTOM · Architecture", "Attack Surface Pipeline", "Python · Sockets")
    steps = [
        ("1. Scope", "Allowlist\nCIDR / host\nchecks", ALLOW),
        ("2. Probe", "Socket port\n& banner\ndiscovery", DETECT),
        ("3. Fingerprint", "Service &\nversion\nmatching", LANTERN),
        ("4. CVE Map", "Known vuln\nlookup &\ncontext", HOLD),
        ("5. Score", "Prioritized\nrisk score\nreport", BLOCK),
    ]
    xs = [6, 24, 42, 60, 78]
    for i, (t, b, c) in enumerate(steps):
        box(ax, xs[i], 23, 15.5, 22, t, b, accent=c, title_size=10.5, body_size=8.8)
        if i < 4:
            arrow(ax, xs[i] + 15.8, 34, xs[i + 1] - 0.3, 34)
    ax.text(50, 12.5, "Modular reconnaissance engine built strictly for authorized security assessments.",
            color=MOON, fontsize=11, ha="center")
    ax.text(50, 7.6, "Python   ·   Raw Sockets   ·   Pytest   ·   Ongoing Build",
            color=LANTERN, fontsize=9.8, ha="center", fontweight="bold")
    save(fig, "phantom-1.webp")

    # 2. Scope Allowlisting
    fig, ax = new_fig("PHANTOM · Guardrails", "Scan-Scope Allowlisting", "Fail-Closed")
    box(ax, 6, 17, 40, 30, "Authorized Target",
        "Explicit allowlist entries\nvalidated before any socket opens.\n\n• Hostname & IP resolution\n• Boundary checks per scan\n• Audit trail of every probe",
        accent=ALLOW, title_size=13, body_size=9.5)
    box(ax, 54, 17, 40, 30, "Out-of-Scope Target",
        "Refused before packets leave.\nNo accidental external scanning.\n\n• Unlisted IPs blocked\n• Wildcard drift rejected\n• Clean error + exit code",
        accent=BLOCK, title_size=13, body_size=9.5)
    ax.text(50, 8.8, "Safety is enforced at the entry boundary — authorization precedes discovery.",
            color=MUTED, fontsize=10.5, ha="center")
    save(fig, "phantom-2.webp")

    # 3. Socket Probing
    fig, ax = new_fig("PHANTOM · Discovery", "Socket-Based Probing", "TCP / Banner")
    box(ax, 6, 26, 25, 19, "Connect Probe", "Timeout-bounded\nTCP handshake\nper allowed host", accent=DETECT)
    box(ax, 37.5, 26, 25, 19, "State Classifier", "Open / Closed /\nFiltered buckets\nwith latency", accent=LANTERN)
    box(ax, 69, 26, 25, 19, "Banner Capture", "Safe read-only\nservice greeting\nextraction", accent=ALLOW)
    arrow(ax, 31.3, 35.5, 37.2, 35.5)
    arrow(ax, 62.8, 35.5, 68.7, 35.5)
    box(ax, 12, 8.5, 76, 12, "Zero Heavy External Scanners Required",
        "Built directly on Python sockets to understand packet behavior, timeouts, and error semantics.",
        accent=HOLD, title_size=11.5, body_size=9.4)
    save(fig, "phantom-3.webp")

    # 4. Fingerprinting
    fig, ax = new_fig("PHANTOM · Analysis", "Service Fingerprinting", "Stage 03")
    rows = [
        ("22 / tcp", "SSH Service", "Protocol banner & version parse", DETECT),
        ("80 / 443", "HTTP / TLS", "Server headers & endpoint clues", ALLOW),
        ("5432 / 3306", "Databases", "Exposure & auth surface flag", HOLD),
        ("Custom", "App Ports", "Unusual listeners surfaced", BLOCK),
    ]
    y = 40
    for port, svc, desc, col in rows:
        ax.add_patch(FancyBboxPatch((8, y - 2), 84, 7.6, boxstyle="round,pad=0.2,rounding_size=1.2",
                                    facecolor=PANEL, edgecolor=EDGE))
        ax.add_patch(Circle((12.5, y + 1.8), 1.4, facecolor=col, edgecolor="none"))
        ax.text(16.5, y + 1.8, port, color=LANTERN, fontsize=10.5, va="center", fontweight="bold")
        ax.text(35, y + 1.8, svc, color=MOON, fontsize=11, va="center", fontweight="bold")
        ax.text(56, y + 1.8, desc, color=MUTED, fontsize=9.8, va="center")
        y -= 9.5
    save(fig, "phantom-4.webp")

    # 5. CVE & Risk Scoring
    fig, ax = new_fig("PHANTOM · Prioritization", "CVE Mapping & Risk Score", "Signal > Noise")
    labels = ["Critical", "High", "Medium", "Low"]
    vals = [9.2, 7.4, 4.8, 2.3]
    cols = [BLOCK, HOLD, DETECT, ALLOW]
    for i, (lbl, v, c) in enumerate(zip(labels, vals, cols)):
        by = 39 - i * 8.2
        ax.text(9, by + 2.0, lbl, color=MOON, fontsize=11, va="center", fontweight="bold")
        ax.add_patch(FancyBboxPatch((24, by), 60, 4.2, boxstyle="round,pad=0.1,rounding_size=1.0",
                                    facecolor=PANEL2, edgecolor=EDGE))
        ax.add_patch(FancyBboxPatch((24, by), 60 * (v / 10.0), 4.2, boxstyle="round,pad=0.1,rounding_size=1.0",
                                    facecolor=c, edgecolor="none"))
        ax.text(88, by + 2.1, f"{v:.1f}", color=MOON, fontsize=10.5, va="center", ha="center", fontweight="bold")
    ax.text(50, 7.5, "Illustrative scoring bands mapping discovered services to actionable remediation order.",
            color=MUTED, fontsize=9.3, ha="center")
    save(fig, "phantom-5.webp")

    # 6. Pytest Suite
    fig, ax = new_fig("PHANTOM · Verification", "Automated Pytest Suite", "Ongoing")
    box(ax, 7, 21, 26, 25, "Scope Tests", "Verify allowlist\nrejections, CIDR\nedges & hosts", accent=ALLOW)
    box(ax, 37, 21, 26, 25, "Probe Tests", "Mock sockets,\ntimeouts, closed\n& reset ports", accent=DETECT)
    box(ax, 67, 21, 26, 25, "Scoring Tests", "Deterministic\nparsing & CVE\nrisk outputs", accent=LANTERN)
    ax.text(50, 11.2, "github.com/inigar23", color=LANTERN, fontsize=13, ha="center", fontweight="bold")
    ax.text(50, 6.8, "Active development  ·  Cybersecurity & CTI learning track", color=MUTED, fontsize=9.8, ha="center")
    save(fig, "phantom-6.webp")


# ===================== INDOOR UWB LOCALIZATION (6 plates) =====================
def make_uwb():
    # 1. Overview
    fig, ax = new_fig("Indoor Localization · Research", "Ultra-Wideband Positioning", "UWB · Ongoing")
    anchors = [(18, 42, "A0"), (82, 42, "A1"), (18, 12, "A2"), (82, 12, "A3")]
    tag = (53, 28)
    for ax0, ay0, lbl in anchors:
        ax.plot([ax0, tag[0]], [ay0, tag[1]], color=LANTERN, ls="--", lw=1.4, alpha=0.8, zorder=1)
        for rad in (6.5, 11.5):
            ax.add_patch(Circle((ax0, ay0), rad, fill=False, edgecolor=DETECT, lw=0.8, alpha=0.22, zorder=1))
        ax.add_patch(Circle((ax0, ay0), 3.1, facecolor=PANEL2, edgecolor=DETECT, lw=1.8, zorder=2))
        ax.text(ax0, ay0, lbl, color=MOON, fontsize=10, ha="center", va="center", fontweight="bold", zorder=3)
    ax.add_patch(Circle(tag, 3.3, facecolor=LANTERN, edgecolor=MOON, lw=1.6, zorder=2))
    ax.text(tag[0], tag[1] - 6.0, "Tracked Tag", color=LANTERN, fontsize=10.5, ha="center", fontweight="bold", zorder=3)
    ax.text(50, 6.4, "GPS fails indoors — UWB short pulses resolve distance at fine resolution.",
            color=MUTED, fontsize=10, ha="center")
    save(fig, "uwb-1.webp")

    # 2. TWR
    fig, ax = new_fig("Indoor Localization · Physics", "Two-Way Ranging (TWR)", "Time-of-Flight")
    box(ax, 8, 26, 26, 18, "Tag Node", "Sends Poll\nRecords t1 & t4\nComputes distance", accent=LANTERN)
    box(ax, 66, 26, 26, 18, "Anchor Node", "Receives Poll (t2)\nReplies Resp (t3)\nFixed known XYZ", accent=DETECT)
    arrow(ax, 34.6, 39, 65.4, 39, color=LANTERN)
    ax.text(50, 41.2, "Poll  (t₁ → t₂)", color=MOON, fontsize=9.8, ha="center")
    arrow(ax, 65.4, 31, 34.6, 31, color=DETECT)
    ax.text(50, 27.6, "Response  (t₃ → t₄)", color=MOON, fontsize=9.8, ha="center")
    box(ax, 12, 8.5, 76, 12, "d = c · [ (t₄ − t₁) − (t₃ − t₂) ] / 2",
        "Removes need for tight clock sync between tag and anchor nodes.",
        accent=ALLOW, title_size=12.5, body_size=9.4)
    save(fig, "uwb-2.webp")

    # 3. Geometry
    fig, ax = new_fig("Indoor Localization · Math", "Anchor Geometry & 3D Fix", "Trilateration")
    t = np.linspace(0, 2 * np.pi, 200)
    for cx, cy, r, col in [(36, 33, 18, DETECT), (64, 33, 18, ALLOW), (50, 18, 16, HOLD)]:
        ax.plot(cx + r * np.cos(t), cy + r * np.sin(t), color=col, lw=1.6, alpha=0.85)
        ax.add_patch(Circle((cx, cy), 1.8, facecolor=col, edgecolor=MOON, lw=0.8))
    ax.add_patch(Circle((50, 27.5), 2.4, facecolor=LANTERN, edgecolor=MOON, lw=1.4))
    ax.text(50, 32.0, "Fix", color=LANTERN, fontsize=10, ha="center", fontweight="bold")
    ax.text(50, 4.8, "Wide anchor spread minimizes dilution of precision across the room.",
            color=MUTED, fontsize=9.8, ha="center")
    save(fig, "uwb-3.webp")

    # 4. Stack
    fig, ax = new_fig("Indoor Localization · Integration", "Hardware–Software Stack", "End-to-End")
    box(ax, 6, 22, 20, 24, "UWB Radio", "Anchor & tag\nmodules\nTWR frames", accent=DETECT, title_size=11)
    box(ax, 29, 22, 20, 24, "Embedded MCU", "SPI / serial\nranging loop\n& timestamps", accent=ALLOW, title_size=11)
    box(ax, 52, 22, 20, 24, "Solver", "Trilateration\n& outlier\nfiltering", accent=LANTERN, title_size=11)
    box(ax, 75, 22, 19, 24, "Visualizer", "Live room\nposition &\ntrajectory", accent=HOLD, title_size=11)
    for x in (26.2, 49.2, 72.2):
        arrow(ax, x, 34, x + 2.6, 34)
    ax.text(50, 10, "Bridging RF hardware timing with clean numerical geometry in software.",
            color=MOON, fontsize=10.8, ha="center")
    save(fig, "uwb-4.webp")

    # 5. Multipath
    fig, ax = new_fig("Indoor Localization · Challenges", "Multipath & Signal Noise", "Research")
    box(ax, 7, 17, 40, 30, "Indoor Error Sources",
        "• Wall & furniture reflections\n• Non-Line-of-Sight (NLOS) bias\n• Antenna orientation shifts\n• Clock drift across bursts",
        accent=BLOCK, title_size=12.5, body_size=9.8)
    box(ax, 53, 17, 40, 30, "Mitigation Strategies",
        "• Elevated corner anchor layout\n• Range residual rejection\n• Temporal smoothing filters\n• Repeatable bench calibration",
        accent=ALLOW, title_size=12.5, body_size=9.8)
    ax.text(50, 8.2, "Ongoing research & prototyping — CCE hardware-software focus.",
            color=MUTED, fontsize=9.8, ha="center")
    save(fig, "uwb-5.webp")

    # 6. Milestones
    fig, ax = new_fig("Indoor Localization · Roadmap", "Next Prototype Milestones", "Ongoing")
    phases = [
        ("Phase 1", "Literature &\nRF Timing Study", ALLOW),
        ("Phase 2", "Anchor–Tag\nBench Ranging", DETECT),
        ("Phase 3", "Position Solver\n& Live Plot", LANTERN),
        ("Phase 4", "Accuracy & NLOS\nEvaluation", HOLD),
    ]
    xs = [6, 29, 52, 75]
    for i, (p, d, c) in enumerate(phases):
        box(ax, xs[i], 23, 19.5, 22, p, d, accent=c, title_size=11.5, body_size=9.2)
        if i < 3:
            arrow(ax, xs[i] + 19.8, 34, xs[i + 1] - 0.3, 34)
    ax.text(50, 10.5, "Amrita Vishwa Vidyapeetham  ·  Ongoing Undergraduate Research",
            color=LANTERN, fontsize=10.5, ha="center", fontweight="bold")
    save(fig, "uwb-6.webp")


# ===================== VIBEGUARD — YC26 STACKVERSE (6 plates) =====================
def make_vibeguard():
    # 1. Four Problems + At a glance
    fig, ax = new_fig("VibeGuard · YC26 Stackverse", "Safety & Cost Layer for Agents", "MIT · Ongoing")
    probs = [
        (6, 28, 42, 20, "1. Cheating on tests", "Agent deletes or edits failing tests\nor skips checks to fake a pass.", BLOCK),
        (52, 28, 42, 20, "2. Unapproved risky actions", "Unvetted package installs, rm -rf,\nDROP TABLE, or reading secrets.", HOLD),
        (6, 6, 42, 19, "3. Runaway cost", "Stuck retry loops can quietly\ndrain an entire API budget.", DETECT),
        (52, 6, 42, 19, "4. Guardrail tampering", "Agent edits policy.yaml, reads\napproval token, or self-approves.", LANTERN),
    ]
    for x, y, w, h, t, b, c in probs:
        box(ax, x, y, w, h, t, b, accent=c, title_size=11.5, body_size=8.9)
    save(fig, "vibeguard-1.webp")

    # 2. See, Control, Steer Workflow
    fig, ax = new_fig("VibeGuard · Workflow", "See, Control, Steer", "Fail-Closed")
    box(ax, 30, 39, 40, 10.5, "AI Coding Agent (local Python)", "Every request & tool call passes through VibeGuard", accent=MOON, title_size=10.5, body_size=8.2)
    box(ax, 8, 21, 36, 13.5, "LLM Guard (Budget First)", "Checks token & $0.50 cap before\nany model call leaves the machine.", accent=DETECT, title_size=10.8, body_size=8.5)
    box(ax, 54, 21, 38, 13.5, "Policy Engine (policy.yaml)", "Deterministic rules — zero AI.\nStrictest wins: Block > Hold > Detect > Allow", accent=LANTERN, title_size=10.5, body_size=8.2)
    arrow(ax, 41, 38.7, 29, 35.0, color=DETECT)
    arrow(ax, 59, 38.7, 70, 35.0, color=LANTERN)
    box(ax, 8, 6, 84, 10.5, "SQLite Audit Log (secrets redacted) + Live Dashboard",
        "Activity feed  ·  Spend meter  ·  Human approval queue  ·  Steering feedback",
        accent=ALLOW, title_size=10.8, body_size=8.6)
    arrow(ax, 26, 20.6, 26, 16.9, color=DETECT)
    arrow(ax, 73, 20.6, 73, 16.9, color=ALLOW)
    save(fig, "vibeguard-2.webp")

    # 3. Four Deterministic Decisions
    fig, ax = new_fig("VibeGuard · Policy Engine", "Four Decisions, No AI Guesswork", "policy.yaml")
    decs = [
        ("ALLOW", "Runs immediately & logged. Reading src/, running pytest, new tests.", ALLOW),
        ("DETECT", "Runs with warning badge. Spending crosses 75% of session budget.", DETECT),
        ("HOLD", "Paused for human Approve/Reject. pip install, rm -rf, DROP TABLE, git push.", HOLD),
        ("BLOCK", "Denied + steering message. Editing tests, --no-verify, .env, guardrail files.", BLOCK),
    ]
    for i, (tag, desc, c) in enumerate(decs):
        y = 40 - i * 9.8
        ax.add_patch(FancyBboxPatch((6, y), 88, 7.8, boxstyle="round,pad=0.2,rounding_size=1.3",
                                    facecolor=PANEL, edgecolor=EDGE))
        ax.add_patch(FancyBboxPatch((7.5, y + 1.5), 16, 4.8, boxstyle="round,pad=0.1,rounding_size=1.0",
                                    facecolor=c, edgecolor="none"))
        ax.text(15.5, y + 3.9, tag, color=NIGHT, fontsize=10, ha="center", va="center", fontweight="bold")
        ax.text(26.5, y + 3.9, desc, color=MOON, fontsize=9.6, va="center")
    ax.text(50, 5.2, "Paths resolved & commands parsed first so ../tests/ and symlinks cannot slip through.",
            color=MUTED, fontsize=9.0, ha="center")
    save(fig, "vibeguard-3.webp")

    # 4. SHA-256 Approval Lock
    fig, ax = new_fig("VibeGuard · Human Approval", "SHA-256 Fingerprint Lock", "Run Once")
    flow = [
        ("1. Detect", "Risky action\nhits HOLD", HOLD),
        ("2. Hash", "Fingerprint\n(SHA-256)\nsaved", DETECT),
        ("3. Review", "Human clicks\nApprove /\nReject", LANTERN),
        ("4. Verify", "Hash checked\nbefore\nexecution", ALLOW),
        ("5. Run 1x", "Expires;\nreplay\nblocked", ALLOW),
    ]
    xs = [6, 24, 42, 60, 78]
    for i, (t, b, c) in enumerate(flow):
        box(ax, xs[i], 25, 15.5, 21, t, b, accent=c, title_size=10.5, body_size=8.6)
        if i < 4:
            arrow(ax, xs[i] + 15.8, 35.5, xs[i + 1] - 0.3, 35.5)
    fails = [
        (6, "Reject / Timeout", "Steering message sent.\nNothing runs.", BLOCK),
        (36, "Changed Args / Replay", "Blocked + tampering\nalert raised.", BLOCK),
        (66, "Dashboard / DB Down", "Treated as timeout,\nnever approved.", BLOCK),
    ]
    for x, t, b, c in fails:
        box(ax, x, 7, 28, 13, t, b, accent=c, title_size=9.8, body_size=8.3)
    save(fig, "vibeguard-4.webp")

    # 5. FinOps Spend Control
    fig, ax = new_fig("VibeGuard · FinOps", "Hard Spend & Loop Caps", "$0.50 / Session")
    # Progress bar
    ax.add_patch(FancyBboxPatch((8, 37), 63, 7.5, boxstyle="round,pad=0.1,rounding_size=1.0",
                                facecolor=ALLOW, edgecolor="none"))
    ax.add_patch(FancyBboxPatch((71, 37), 21, 7.5, boxstyle="round,pad=0.1,rounding_size=1.0",
                                facecolor=HOLD, edgecolor="none"))
    ax.text(39.5, 40.7, "Normal: runs freely (0–75%)", color=NIGHT, fontsize=10.5, ha="center", va="center", fontweight="bold")
    ax.text(81.5, 40.7, "Warning", color=NIGHT, fontsize=10, ha="center", va="center", fontweight="bold")
    ax.text(8, 33.4, "0%", color=MUTED, fontsize=9)
    ax.text(71, 33.4, "75% · 30k tok / $0.375", color=HOLD, fontsize=9, ha="center", fontweight="bold")
    ax.text(92, 33.4, "100% Stop", color=BLOCK, fontsize=9, ha="right", fontweight="bold")

    stats = [
        ("5", "tools guarded", DETECT),
        ("40k", "token hard cap", LANTERN),
        ("$0.50", "session cost cap", HOLD),
        ("3×", "repeat stop limit", BLOCK),
    ]
    for i, (val, lbl, col) in enumerate(stats):
        box(ax, 6 + i * 22.8, 11, 20, 17, val, lbl, accent=col, title_size=19, body_size=8.8)
    ax.text(50, 5.6, "Either limit alone stops the session. Provider API key cap serves as backstop.",
            color=MUTED, fontsize=9.0, ha="center")
    save(fig, "vibeguard-5.webp")

    # 6. 32 Tests, 3 Demos & Stack
    fig, ax = new_fig("VibeGuard · Proof & Stack", "32 Policy Tests & 3 Live Demos", "Ongoing")
    demos = [
        (6, 26, 28, 22, "Demo 1", "Test tampering,\n--no-verify & .env\n→ All BLOCKED", BLOCK),
        (36, 26, 28, 22, "Demo 2", "pip install & DROP\nTABLE → HOLD\nSHA-256 approved 1×", HOLD),
        (66, 26, 28, 22, "Demo 3", "Retry loop burns\ntokens → 75% warn,\n3× & $0.50 stop", ALLOW),
    ]
    for x, y, w, h, t, b, c in demos:
        box(ax, x, y, w, h, t, b, accent=c, title_size=11.5, body_size=8.8)
    box(ax, 6, 8, 88, 13.5, "Free Open-Source Stack (Localhost MVP)",
        "Python · PyYAML · Pydantic  |  FastAPI · SQLite  |  Next.js · TypeScript · Tailwind\nHonest positioning: guardrail for well-behaved agents, not an OS-level sandbox.",
        accent=DETECT, title_size=11.0, body_size=8.8)
    save(fig, "vibeguard-6.webp")


if __name__ == "__main__":
    make_phantom()
    make_uwb()
    make_vibeguard()
    print("Generated 18 WebP folio plates in", OUT)
