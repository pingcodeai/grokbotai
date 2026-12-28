"""Render the Grok Bot mobile guide cover in the site's editorial style."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / ".tmp-mobile-article/grok-bot-mobile-cover.svg"

svg = """<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#23385f" stroke-width="1"/>
    </pattern>
    <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f5f8ff"/>
      <stop offset="1" stop-color="#dbe7ff"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#0c1b3a"/>
  <rect width="1200" height="630" fill="url(#grid)" opacity="0.7"/>
  <circle cx="1090" cy="88" r="240" fill="#24447c" opacity="0.28"/>
  <circle cx="82" cy="594" r="240" fill="#1e3b70" opacity="0.3"/>
  <rect x="58" y="56" width="310" height="42" rx="4" fill="#101010"/>
  <text x="76" y="84" fill="white" font-family="Arial, sans-serif" font-size="19" font-weight="700" letter-spacing="1.5">GROK BOT / MOBILE</text>
  <rect x="58" y="127" width="96" height="42" fill="#4d8df7" stroke="#f6f1df" stroke-width="2"/>
  <text x="75" y="155" fill="white" font-family="PingFang SC, Heiti SC, sans-serif" font-size="18" font-weight="700">新手入门</text>
  <text x="58" y="235" fill="white" font-family="PingFang SC, Heiti SC, sans-serif" font-size="51" font-weight="800">Grok Bot 手机版</text>
  <text x="58" y="302" fill="white" font-family="PingFang SC, Heiti SC, sans-serif" font-size="47" font-weight="800">怎么用？</text>
  <text x="60" y="370" fill="#b9cff8" font-family="PingFang SC, Heiti SC, sans-serif" font-size="26">iPhone 与 Android</text>
  <text x="60" y="412" fill="#b9cff8" font-family="PingFang SC, Heiti SC, sans-serif" font-size="26">安装 · 同步 · 审批</text>
  <rect x="60" y="457" width="472" height="4" fill="#f4e9c9"/>
  <text x="60" y="501" fill="#f4e9c9" font-family="PingFang SC, Heiti SC, sans-serif" font-size="19">同一账号，同一组 Bot 和对话</text>

  <g transform="translate(660 76)">
    <rect x="12" y="15" width="374" height="475" rx="48" fill="#05070c" opacity="0.55"/>
    <rect width="374" height="475" rx="48" fill="#111827" stroke="#f4e9c9" stroke-width="5"/>
    <rect x="18" y="18" width="338" height="439" rx="34" fill="url(#screen)"/>
    <rect x="131" y="28" width="112" height="22" rx="11" fill="#111827"/>
    <circle cx="187" cy="130" r="54" fill="#050505"/>
    <ellipse cx="167" cy="108" rx="7" ry="17" fill="white" transform="rotate(-28 167 108)"/>
    <ellipse cx="204" cy="103" rx="6" ry="14" fill="white" transform="rotate(-28 204 103)"/>
    <text x="187" y="212" text-anchor="middle" fill="#111827" font-family="Arial, sans-serif" font-size="28" font-weight="700">Grok Bot</text>
    <g transform="translate(49 252)">
      <rect width="128" height="74" rx="13" fill="white" stroke="#95acd7" stroke-width="2"/>
      <circle cx="30" cy="29" r="15" fill="#111827"/>
      <text x="55" y="28" fill="#111827" font-family="Arial, sans-serif" font-size="18" font-weight="700">iPhone</text>
      <text x="55" y="51" fill="#5c6d8e" font-family="PingFang SC, sans-serif" font-size="14">App Store</text>
    </g>
    <g transform="translate(197 252)">
      <rect width="128" height="74" rx="13" fill="white" stroke="#95acd7" stroke-width="2"/>
      <path d="M20 20 L20 48 L47 34 Z" fill="#4d8df7"/>
      <text x="52" y="28" fill="#111827" font-family="Arial, sans-serif" font-size="17" font-weight="700">Android</text>
      <text x="52" y="51" fill="#5c6d8e" font-family="PingFang SC, sans-serif" font-size="14">Google Play</text>
    </g>
    <rect x="49" y="355" width="276" height="55" rx="16" fill="#4d8df7"/>
    <text x="187" y="389" text-anchor="middle" fill="white" font-family="PingFang SC, Heiti SC, sans-serif" font-size="20" font-weight="700">随时查看并批准任务</text>
  </g>
  <g transform="translate(1052 520)">
    <rect x="8" y="10" width="90" height="62" fill="#020812"/>
    <rect width="90" height="62" fill="#f4e9c9" stroke="#0b0b0b" stroke-width="5"/>
    <text x="45" y="41" text-anchor="middle" fill="#111" font-family="Arial, sans-serif" font-size="25" font-weight="700">056</text>
  </g>
</svg>
"""

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
OUTPUT.write_text(svg, encoding="utf-8")
print(OUTPUT)
