# Daryl B. Coston Portfolio

Personal portfolio for Daryl B. Coston, Computer Technology student at Bowie State University (CTEC 450, Case Studies in Computer Security).

**Live site:** https://costondb.github.io/portfolio/

## Features

| Requirement | Where it lives |
|---|---|
| Home, About, Projects, Resume, Contact sections | `index.html` |
| Interactive chatbot | `chatbot.js` (button in the bottom-right corner of the site) |
| QR code linking to the site | Resume section of `index.html`, header of `resume.html`, and the PDF resume |
| Updated, downloadable resume | `resume.html` (web version) and `assets/Daryl_Coston_Resume.pdf` |
| Bonus: NLP chatbot | See "How the chatbot works" below |
| Bonus: blog | Blog section of `index.html` |

## Project structure

```
portfolio/
├── index.html        Main single-page site (all sections)
├── styles.css        Layout, theme, responsive rules, chatbot styling
├── script.js         Mobile nav, QR code generation, contact form validation
├── chatbot.js        DarylBot: knowledge base + NLP matching + chat UI
├── resume.html       Printable web resume with its own QR code
├── assets/
│   ├── Daryl_Coston_Resume.pdf   Downloadable resume
│   └── qr-code.png               Static QR image of the live site URL
└── README.md
```

## Navigating the site

- The top navigation bar jumps to each section. On phones it collapses into a menu button.
- **Projects** shows cards for each project, with links where a public page exists.
- **Resume** links to the web resume and the PDF download, and shows a QR code for the site.
- **Contact** has a form that validates the name, email, and message, then opens the visitor's email app with the message filled in. A static site has no backend server, so this keeps delivery reliable without a third-party service.
- The green **Ask about Daryl** button opens the chatbot.

## How the chatbot works

DarylBot runs entirely in the browser with no API keys or outside services. Each message goes through a small natural language processing pipeline:

1. **Normalization:** lowercase, remove punctuation, expand contractions (`what's` to `what is`).
2. **Tokenization and stopword removal:** split into words and drop filler like "the", "is", "can".
3. **Stemming:** a suffix-stripping stemmer maps `projects`, `built`, and `building` toward shared roots.
4. **Synonym expansion:** each word is expanded with synonyms (for example `job` also matches `work`, `career`, `employment`). Each original word can only score once per topic, so synonyms improve recall without inflating scores.
5. **Typo tolerance:** Levenshtein edit distance lets `pyhton` still match `python`.
6. **Intent scoring:** every topic in the knowledge base is scored, normalized by question length, and the best match above a threshold wins. Otherwise the bot suggests topics it knows.
7. **Conversation context:** the bot remembers the last topic, so follow-ups like "tell me more" return extra detail.

To add knowledge, add an object to the `INTENTS` array in `chatbot.js`:

```js
{
  id: "certifications",
  keywords: ["cert", "certification", "comptia", "security+"],
  answer: "Short answer shown first.",
  more: "Optional extra detail returned for 'tell me more'."
}
```

You can test it from the browser console with `DarylBot.respond("what are his skills")`.

## QR code

The QR codes on the site are generated in the browser with [qrcodejs](https://github.com/davidshimjs/qrcodejs) from the page's own address, so they always point to wherever the site is hosted. The PDF resume uses a static QR image of the live URL.

## Running locally

No build step. Open `index.html` in a browser, or run a local server:

```bash
python -m http.server 8000
```

then visit http://localhost:8000.

## Deploying with GitHub Pages

1. Create a public repository named `portfolio` and upload these files to the root.
2. In the repo, go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. After a minute the site is live at `https://costondb.github.io/portfolio/`.

## Other projects

- [Showroom Creative](https://showroomcreative.com): company website for my video production agency (HTML, Netlify, custom domain)
- Static website on AWS S3
- Wireshark network traffic analysis (CTEC 445)

## Tech

HTML5, CSS3 (Grid, Flexbox, custom properties, media queries), vanilla JavaScript (ES6), qrcodejs, GitHub Pages.
