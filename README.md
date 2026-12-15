# CipherGuard — Password Strength Checker

A responsive, privacy-first **Password Strength Checker** web application built with vanilla **HTML**, **CSS**, and **JavaScript** in a dark cybersecurity theme with neon green and blue accents.

## Features

- **Real-Time Strength Evaluation:** Instant **Weak**, **Medium**, and **Strong** ratings with a 0–100 score and animated progress meter.
- **Password Length Analysis:** Exact character count, length tier classification (`<8 Critical`, `8–11 Basic`, `12–15 Good`, `16+ Strong`), estimated entropy (bits), and estimated offline brute-force crack time.
- **Character Composition Checklist:** Live indicators for length (`12+`), lowercase letters, uppercase letters, numbers, and special symbols.
- **Pattern & Weakness Detection:** Flags common leaked passwords, sequential characters (`1234`, `abcd`), keyboard walks (`qwerty`, `asdf`), repeated characters, and embedded years.
- **Security Mentor Recommendations:** Dynamic, prioritized tips tailored to strengthen the entered password.
- **Show / Hide & Clear Controls:** Accessible password visibility toggle (`aria-pressed`) and one-click clear button.
- **Modern Cybersecurity UI:** Dark glassmorphic design with neon green (`#00ff9d`) and neon blue (`#00d4ff`) highlights, fully responsive across desktop and mobile viewports.

## Security & Privacy Architecture

This application is engineered with strict client-side privacy guarantees:

- **100% Local Processing:** All password scoring, entropy math, and pattern detection execute strictly in browser memory.
- **Zero Transmission:** No `fetch`, `XMLHttpRequest`, WebSockets, analytics, or external CDN assets are used. `index.html` also enforces a strict Content Security Policy (`connect-src 'none'`).
- **Zero Persistence:** Passwords are never written to `localStorage`, `sessionStorage`, `IndexedDB`, or cookies, and autocomplete/spellcheck are disabled on the input field.
- **Zero Console Logging:** No `console.*` statements exist in `script.js`, ensuring entered passwords are never leaked to browser DevTools logs.

## Project Structure

```text
Pass-checker/
├── index.html   # Semantic HTML structure & strict CSP
├── style.css    # Dark cybersecurity theme, neon accents & responsive layout
├── script.js    # In-memory password analysis engine & DOM updates
└── README.md    # Project documentation
```

## Usage

1. Open `index.html` directly in any modern web browser (no build step or server required).
2. Type a password or passphrase into the **Password Analyzer** input to view real-time metrics and security recommendations.
3. Use the eye icon to toggle password visibility or the `×` button to clear the input immediately.
