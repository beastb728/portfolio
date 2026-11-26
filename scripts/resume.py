"""Builds public/resume.pdf. Edit the content below, then: python3 scripts/resume.py
Every fact here comes from the project READMEs or the site. Add grades and experience yourself."""
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether

OUT = Path(__file__).resolve().parent.parent / "public" / "resume.pdf"
INK, MUTED, ACCENT = HexColor("#111318"), HexColor("#5a6070"), HexColor("#1f4dff")

name = ParagraphStyle("name", fontName="Helvetica-Bold", fontSize=20, leading=23, textColor=INK)
contact = ParagraphStyle("contact", fontName="Helvetica", fontSize=8.8, leading=12, textColor=MUTED)
head = ParagraphStyle("head", fontName="Helvetica-Bold", fontSize=9.5, leading=12, textColor=ACCENT, spaceBefore=9, spaceAfter=3)
title = ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=9.6, leading=12.5, textColor=INK)
right = ParagraphStyle("right", parent=title, fontName="Helvetica", textColor=MUTED, alignment=2, fontSize=8.8)
body = ParagraphStyle("body", fontName="Helvetica", fontSize=9, leading=12, textColor=INK)
bullet = ParagraphStyle("bullet", parent=body, leftIndent=10, bulletIndent=1)

def a(url, text):
    return f'<link href="{url}" color="#1f4dff">{text}</link>'

def row(left, rt):
    t = Table([[Paragraph(left, title), Paragraph(rt, right)]], colWidths=["88%", "12%"])
    t.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                           ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 1)]))
    return t

GH = "https://github.com/beastb728/"
projects = [
    ("Ripple", "ripple", "TypeScript, Web Audio, DSP, PyTorch/ONNX", [
        "Touchless gestures for any laptop using only its speaker and microphone: an 18&#8211;21 kHz tone and the Doppler shift off a moving hand. Library, Chrome MV3 extension and lab page.",
        "Real-time FFT pipeline (4096-sample Hann, ~47 frames/s), rule-based recogniser plus a 26k-parameter CNN; 28 tests against a physics simulation of speaker, hand and mic.",
        "First real-hardware test found seven false gestures in 12 s on a weak tone; added a 30 dB signal floor and automatic tone hopping. Prototype: real-hand gestures not yet validated.",
    ]),
    ("FogLink", "FogLink", "Kotlin, Go, WebSockets, OpenStreetMap", [
        "Phone-based collision warning for fog on Indian expressways: a hard stop ahead triggers a spoken alert for drivers up to 2 km behind on the same carriageway.",
        "Go relay never sees GPS (map-matched position along the road only); 323 ms median from event to spoken alert through the live relay.",
        "Built a traffic simulator: 91% fewer vehicles involved at 50 m visibility with full adoption, and little benefit at 10% adoption.",
    ]),
    ("EzPC &#8212; ETHGlobal Mumbai 2026, team of four", "EzPC", "Node.js, AI agents, A2A/MCP, Hedera x402", [
        "AI agent that plans a gaming PC, negotiates with shop agents and pays for its own data in USDC.",
        "The agent never holds a wallet: a separate Guard service spends only from a user-approved on-chain allowance, fails closed, logs every decision, and needs World ID plus a signature for larger payments.",
    ]),
    ("Urban Heat Intelligence Platform", "urban-heat-intelligence-platform", "Python, XGBoost, SHAP, Landsat 8", [
        "Explains land surface temperature across Delhi and simulates greening and cool-roof interventions.",
        "Monotonic constraints keep the model physically sensible; R&#178; 0.61 &#8594; 0.71 and RMSE 3.1 &#8594; 2.6 &#176;C over a random-forest baseline.",
    ]),
    ("Chat Wrapped", "chat-wrapped", "JavaScript, Web Workers, Canvas, PWA", [
        "Wrapped-style story cards and a party game from a WhatsApp export, entirely in the browser with zero dependencies.",
        "CSP-enforced privacy: zero network requests after a file is chosen; parsing in a Web Worker for 100k+ message chats; custom zip reader on DecompressionStream.",
    ]),
    ("BitTorrent client from scratch", "bittorrent-from-scratch", "Python, TCP, peer-to-peer", [
        "Bencode parsing, tracker peer discovery, peer-wire handshake, 16 KB block downloads and SHA-1 piece verification.",
    ]),
    ("Emergent communication", "emergent-language", "Python, reinforcement learning (DQN)", [
        "Sender and receiver agents learn a two-symbol language for navigation, compared with no-communication and random baselines, with compositionality scoring.",
    ]),
]

story = [
    Paragraph("Ishaan Singh", name), Spacer(1, 3),
    Paragraph("B.Tech Computer Science and Engineering, LNMIIT Jaipur &#183; Class of 2028 &#183; New Delhi, India", contact),
    Paragraph(" &#183; ".join([a("mailto:515.ishaansingh@gmail.com", "515.ishaansingh@gmail.com"),
                               a("https://beastb.vercel.app", "beastb.vercel.app"),
                               a("https://github.com/beastb728", "github.com/beastb728"),
                               a("https://www.linkedin.com/in/ishaansingh728/", "linkedin.com/in/ishaansingh728")]), contact),
    Paragraph("Seeking SDE / ML internships for Summer 2027.", contact),

    Paragraph("EDUCATION", head),
    row("The LNM Institute of Information Technology, Jaipur", "2024 &#8211; 2028"),
    Paragraph("B.Tech, Computer Science and Engineering", body),

    Paragraph("PROJECTS", head),
]
for t, repo, stack, bullets in projects:
    block = [row(f'{a(GH + repo, t)} <font name="Helvetica" color="#5a6070" size="8.6">&#183; {stack}</font>', "2026")]
    block += [Paragraph(b, bullet, bulletText="\u2022") for b in bullets]
    block.append(Spacer(1, 4))
    story.append(KeepTogether(block))

story += [
    Paragraph("SKILLS", head),
    Paragraph("<b>Languages:</b> Python, Java, C++, C, SQL, Go, Kotlin, JavaScript, TypeScript", body),
    Paragraph("<b>AI / ML:</b> PyTorch, TensorFlow, scikit-learn, XGBoost, SHAP, RAG, LLM agents, ONNX", body),
    Paragraph("<b>Systems:</b> TCP/IP, sockets, peer-to-peer protocols, WebSockets, Web Audio, Chrome extensions (MV3)", body),
    Paragraph("<b>Tools:</b> Git, Linux, Docker, Vercel, Fly.io", body),

    Paragraph("ACHIEVEMENTS", head),
    Paragraph("ETHGlobal Mumbai 2026: built EzPC with a team of four.", bullet, bulletText="\u2022"),
    Paragraph(f'Codeforces max rating 1373 (pupil), {a("https://codeforces.com/profile/specialcoin", "specialcoin")}; 84 LeetCode problems solved and synced to GitHub.', bullet, bulletText="\u2022"),
]

doc = SimpleDocTemplate(str(OUT), pagesize=A4, leftMargin=40, rightMargin=40, topMargin=34, bottomMargin=30,
                        title="Ishaan Singh - Resume", author="Ishaan Singh")
doc.build(story)
print("wrote", OUT)
