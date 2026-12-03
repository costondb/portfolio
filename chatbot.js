/*
 * DarylBot: a small client-side chatbot that answers questions about Daryl.
 *
 * NLP pipeline (no external services):
 *   1. Normalize: lowercase, strip punctuation, expand contractions.
 *   2. Tokenize and drop stopwords.
 *   3. Stem each token with a light suffix-stripping stemmer.
 *   4. Expand synonyms so "job", "work", and "employment" match the same intent.
 *   5. Fuzzy-match tokens with Levenshtein distance to tolerate typos ("pyhton").
 *   6. Score every intent and answer with the best match above a threshold.
 *   7. Remember the last topic so follow-ups like "tell me more" work.
 */
(function () {
  "use strict";

  // ---------- Knowledge base ----------
  const INTENTS = [
    {
      id: "greeting",
      keywords: ["hi", "hello", "hey", "sup", "yo", "morning", "afternoon", "evening"],
      answer: "Hey! I'm DarylBot. Ask me about Daryl's skills, projects, education, work experience, or how to contact him.",
    },
    {
      id: "chatbot",
      keywords: ["bot", "chatbot", "darylbot", "nlp"],
      answer: "I'm a rule-based chatbot Daryl wrote in plain JavaScript. I normalize your question, remove filler words, stem words to their roots, expand synonyms, and use Levenshtein distance to handle typos. Then I score each topic I know and reply with the best match.",
    },
    {
      id: "about",
      keywords: ["who", "daryl", "yourself", "introduce", "background", "bio"],
      answer: "Daryl B. Coston is a Computer Technology student at Bowie State University, graduating in December 2026. He's working toward a career as a Cloud Security Engineer and also runs Showroom Creative, a video production agency.",
      more: "He's from Clinton, Maryland, has 12+ years of trombone experience, and is a section leader in Bowie State's Symphony of Soul marching band.",
    },
    {
      id: "education",
      keywords: ["school", "college", "university", "degree", "major", "study", "education", "graduate", "bowie", "class", "course", "gpa"],
      answer: "Daryl is earning a B.S. in Computer Technology at Bowie State University, with expected graduation in December 2026.",
      more: "His coursework includes a Cloud Computing capstone (CTEC 475), network security, Linux/UNIX administration, Windows Server, TCP/IP networking, secure coding in Java and Python, cryptography, and computer security case studies.",
    },
    {
      id: "skills",
      keywords: ["skill", "good", "tech", "technology", "tool", "stack", "abilities", "expertise", "proficient"],
      answer: "Daryl's core skills:\n• Security: packet analysis (Wireshark), intrusion detection, system hardening, access control\n• Systems: Linux, UNIX, Windows Server, Hyper-V\n• Networking: TCP/IP, DNS, DHCP, routing, subnetting\n• Code: Python, Java, JavaScript (Node.js), SQL, Bash, HTML/CSS\n• Cloud: Microsoft Azure (VNets, NSGs, peering, Functions, RBAC, Monitor), AWS S3",
    },
    {
      id: "languages",
      keywords: ["python", "java", "sql", "javascript", "html", "css", "program", "code", "coding", "language", "develop"],
      answer: "Daryl codes in Python, Java, and SQL, and builds websites with HTML, CSS, and JavaScript. He has practiced secure coding techniques in both Java and Python. This site and its chatbot are written in plain JavaScript with no frameworks.",
    },
    {
      id: "security",
      keywords: ["security", "cyber", "cybersecurity", "hack", "wireshark", "packet", "firewall", "intrusion", "vulnerability", "harden", "threat", "network"],
      answer: "Security is Daryl's focus. He has analyzed live network traffic in Wireshark, applied intrusion detection and access control principles, hardened Linux systems, and worked with Security Onion. He's also studied Cisco CyberOps and CCNA material.",
      more: "In his Wireshark project he filtered DNS, HTTP/HTTPS, TCP handshake, and UDP traffic to identify dominant protocols, top destinations, and DNS query volume.",
    },
    {
      id: "cloud",
      keywords: ["cloud", "aws", "amazon", "s3", "azure", "capstone", "vnet", "rbac", "serverless", "host", "deploy", "netlify"],
      answer: "Daryl's biggest cloud project is his Cloud Computing capstone in Microsoft Azure: three virtual networks with locked-down NSGs and VNet peering, a serverless API on Azure Functions, a least-privilege custom RBAC role for a managed identity, and Azure Monitor alerting. He has also hosted a static site on AWS S3. His career goal is cloud security.",
      more: "In the capstone he restricted SSH to a single /32 with key-only login, verified routing before and after peering, confirmed the API returned 200, 400, and 401 correctly, and tested that his custom role allowed the right actions and returned 403 for everything else.",
    },
    {
      id: "projects",
      keywords: ["project", "built", "build", "make", "made", "portfolio", "create", "github", "repo"],
      answer: "Some of Daryl's projects:\n• Multi-network Azure environment (cloud capstone)\n• This portfolio and chatbot (HTML/CSS/JS)\n• Wireshark network traffic analysis\n• Static website on AWS S3\n• Showroom Creative company website and landing page\n• Linux and Windows Server labs in Hyper-V\n• A custom-built desktop PC",
      more: "Scroll to the Projects section for details on each one, or ask me about a specific one like 'Azure' or 'Wireshark'.",
    },
    {
      id: "business",
      keywords: ["showroom", "creative", "business", "company", "agency", "video", "dealership", "entrepreneur", "owner", "founder", "film", "camera"],
      answer: "Daryl founded Showroom Creative, a video production agency that creates content for car dealerships, with restaurants and real estate as secondary markets. He manages sales and clients and works with a contract cameraman and editor.",
      more: "He built the company website himself in HTML, deployed it on Netlify with a custom domain, and built a mobile-first landing page with lead capture. Visit showroomcreative.com.",
    },
    {
      id: "experience",
      keywords: ["experience", "job", "employ", "employment", "career", "history", "worked", "mcdonald", "uber", "doordash", "internship"],
      answer: "Besides running Showroom Creative, Daryl has worked as a delivery driver for Uber Eats (since Dec 2025) and DoorDash (2024 to 2025), a crew member at McDonald's (2021 to 2024), a youth flag football referee, and a Clean County Cadet with the Prince George's County summer youth program.",
      more: "Those roles built his customer service, time management, and teamwork in fast-paced environments.",
    },
    {
      id: "hire",
      keywords: ["hire", "hiring", "available", "opportunity", "role", "position", "intern", "open", "looking", "seeking", "recruit"],
      answer: "Yes! Daryl is seeking an entry-level IT or cybersecurity role, or an internship, where he can help secure cloud and enterprise environments. Reach him at costondb@gmail.com or through the Contact form below.",
    },
    {
      id: "resume",
      keywords: ["resume", "cv", "download", "pdf"],
      answer: "You can view Daryl's resume in the Resume section, or open resume.html directly. There's also a PDF download.",
    },
    {
      id: "contact",
      keywords: ["contact", "email", "reach", "phone", "call", "message", "connect", "linkedin", "touch"],
      answer: "Email Daryl at costondb@gmail.com, or use the Contact form at the bottom of this page.",
    },
    {
      id: "music",
      keywords: ["music", "band", "trombone", "symphony", "soul", "march", "instrument", "play", "hobby", "hobbies", "fun", "interest"],
      answer: "Daryl has played trombone for 12+ years and is a section leader in Bowie State's Symphony of Soul marching band, performing at games, competitions, and halftime shows with 70+ members.",
      more: "He also plays sports (championships in baseball and flag football), does long-distance fitness events, and volunteers in the community.",
    },
    {
      id: "leadership",
      keywords: ["leader", "leadership", "ignite", "organization", "club", "volunteer", "community", "mentor", "team"],
      answer: "Daryl is a section leader in the Symphony of Soul and a member of IGNITE, a Black male empowerment organization at Bowie State focused on mentorship, community service, and academic growth.",
    },
    {
      id: "location",
      keywords: ["where", "location", "live", "based", "city", "maryland", "dc", "relocate"],
      answer: "Daryl is based in Clinton, Maryland, in the DC metro area.",
    },
    {
      id: "thanks",
      keywords: ["thanks", "thank", "thx", "appreciate", "cool", "awesome", "great", "nice"],
      answer: "Anytime! Anything else you want to know about Daryl?",
    },
    {
      id: "bye",
      keywords: ["bye", "goodbye", "later", "cya", "peace"],
      answer: "Thanks for stopping by! Don't forget to reach out at costondb@gmail.com.",
    },
  ];

  const SYNONYMS = {
    work: ["job", "career", "employment"],
    school: ["college", "university", "education"],
    skill: ["abilities", "expertise"],
    contact: ["email", "reach"],
    project: ["portfolio", "built"],
    hire: ["role", "position", "opportunity"],
    security: ["cyber", "cybersecurity"],
  };

  const STOPWORDS = new Set(("a an the is are was were be been am do does did to of in on at for with and or but " +
    "can could would should will i me my you your he his him she her it its we our they them this that " +
    "what which whats tell please any some just also so how ").split(/\s+/).filter(Boolean));

  const FOLLOW_UP = /\b(more|else|elaborate|detail|details|expand|go on|continue)\b/;

  // ---------- NLP helpers ----------
  function normalize(text) {
    return text
      .toLowerCase()
      .replace(/what's/g, "what is")
      .replace(/n't/g, " not")
      .replace(/'s\b/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stem(word) {
    if (word.length <= 4) return word;
    const rules = [
      [/ies$/, "y"], [/ing$/, ""], [/ed$/, ""], [/ly$/, ""], [/ment$/, ""],
      [/ers$/, "er"], [/es$/, "e"], [/s$/, ""],
    ];
    for (const [re, rep] of rules) {
      if (re.test(word)) {
        const out = word.replace(re, rep);
        if (out.length >= 3) return out;
      }
    }
    return word;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[a.length][b.length];
  }

  // Each word in the question becomes a group: its stem plus any synonyms.
  // A group can match a topic at most once, so synonyms widen recall without inflating scores.
  function tokenize(text) {
    const tokens = normalize(text).split(" ").filter((t) => t && !STOPWORDS.has(t));
    return tokens.map((t) => {
      const s = stem(t);
      const group = new Set([s]);
      for (const [root, list] of Object.entries(SYNONYMS)) {
        if (root === s || list.map(stem).includes(s)) {
          group.add(stem(root));
          list.forEach((w) => group.add(stem(w)));
        }
      }
      return [...group];
    });
  }

  // Precompute stemmed keywords for each intent.
  INTENTS.forEach((intent) => { intent.stems = intent.keywords.map(stem); });

  function tokenMatch(token, keyword) {
    if (token === keyword) return 1;
    if (token.length >= 5 && keyword.length >= 5 && (token.startsWith(keyword) || keyword.startsWith(token))) return 0.8;
    const maxDist = keyword.length >= 6 ? 2 : keyword.length >= 4 ? 1 : 0;
    if (maxDist && levenshtein(token, keyword) <= maxDist) return 0.7; // typo tolerance
    return 0;
  }

  function classify(text) {
    const tokens = tokenize(text);
    let best = null;
    let bestScore = 0;
    INTENTS.forEach((intent) => {
      let score = 0;
      tokens.forEach((group) => {
        let m = 0;
        group.forEach((tok) => {
          intent.stems.forEach((kw) => { m = Math.max(m, tokenMatch(tok, kw)); });
        });
        score += m;
      });
      // Slight preference for intents where a larger share of the question matched.
      score = score / Math.sqrt(tokens.length || 1) + score * 0.1;
      if (score > bestScore) { bestScore = score; best = intent; }
    });
    return bestScore >= 0.45 ? best : null;
  }

  // ---------- Conversation state ----------
  let lastIntent = null;

  function respond(text) {
    const clean = normalize(text);
    if (FOLLOW_UP.test(clean) && clean.split(" ").length <= 5) {
      if (lastIntent && lastIntent.more) return lastIntent.more;
      if (lastIntent) return "That's everything I have on that topic. Try asking about another area, like projects or experience.";
      return "Sure! What would you like to know more about? Skills, projects, education, or his business?";
    }
    const intent = classify(text);
    if (!intent) {
      return "I'm not sure about that one. Try asking about Daryl's skills, projects, education, business, experience, or how to contact him.";
    }
    lastIntent = intent;
    return intent.more ? intent.answer + "\n\n(Ask 'tell me more' for details.)" : intent.answer;
  }

  // ---------- UI ----------
  document.addEventListener("DOMContentLoaded", () => {
    const launcher = document.querySelector(".chat-launcher");
    const panel = document.querySelector(".chat");
    const closeBtn = document.querySelector(".chat-close");
    const log = document.querySelector(".chat-log");
    const form = document.querySelector(".chat-form");
    const input = document.querySelector(".chat-input");
    const suggest = document.querySelector(".chat-suggest");
    if (!launcher || !panel) return;

    const SUGGESTIONS = ["What are his skills?", "Show me projects", "Is he open to roles?", "How do I contact him?"];

    function add(text, who) {
      const el = document.createElement("div");
      el.className = "msg " + who;
      el.textContent = text;
      log.appendChild(el);
      log.scrollTop = log.scrollHeight;
      return el;
    }

    function ask(text) {
      if (!text.trim()) return;
      add(text, "user");
      const typing = add("typing...", "bot typing");
      setTimeout(() => {
        typing.remove();
        add(respond(text), "bot");
      }, 350);
    }

    SUGGESTIONS.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = s;
      b.addEventListener("click", () => ask(s));
      suggest.appendChild(b);
    });

    let greeted = false;
    function toggle(open) {
      panel.hidden = !open;
      launcher.setAttribute("aria-expanded", String(open));
      if (open) {
        if (!greeted) { add(INTENTS[0].answer, "bot"); greeted = true; }
        input.focus();
      }
    }

    launcher.addEventListener("click", () => toggle(panel.hidden));
    closeBtn.addEventListener("click", () => toggle(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) toggle(false); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      ask(input.value);
      input.value = "";
    });
  });

  // Exposed for testing in the browser console: DarylBot.respond("your question")
  window.DarylBot = { respond, classify, tokenize };
})();
