// cpl-library.js — Lane C: real CPL Cosmic Pyramid Library module (standalone, NOT wired in).
// EXACT CODE extracted verbatim from ~/workspace/cpl/repo/index.html
// (source sha256 a703f329c86450ae656fe28838bab9b8480b44035cf017b45c1a3e234b634e70, 16260 lines).
// Every extracted line below is byte-identical to the source, original 8-space indent kept.
// Provenance (source line ranges, in order):
//   3787-3964  PLT CONTENT: pltBooks (16 books: author/coverUrl/shopifyUrl/price/chapters/summary)
//   4654-4655  pyramidGlow PointLight (0xffaa44) at (0,2.2,0)
//   4728-4731  pyramidLight cyan PointLight (0x66ffff,3,40,2) at (0,6,0)
//   4792-4811  horizonBodies + addHorizonPlanet() + Left Horizon Crown Planet (ringed)
//              + Right Distant Rose Moon — the big planets around the library
//   4947-5309  contiguous core: PLANETS (12, 3 ringed) 4947-4978 · LIBRARY pillars 4980-4987 ·
//              BOOKS 4989-5175 (bookTitles, shelfPositions, cover/spine canvas textures,
//              shared materials, 6 shelves x 5 books, rune rings) · THE PYRAMID 5177-5214
//              (platform, hieroglyph canvas texture, pyramid, capstone, edges) ·
//              EGYPTIAN DOORWAY 5216-5309 (portal ripple ShaderMaterial, portalPlane,
//              pillars, arch, hieroglyph plane, doorGroup at z=1.45)
// Animation lines in update(time) are likewise verbatim from source:
//   15659-15662 horizon spin · 15672-15677 planet/ring rotation ·
//   15930-15935 rune pulse · 15939 portal uTime · 15951-15954 pyramid glow/capstone pulse
// ONLY adaptations (no extracted line altered): the export wrapper below supplies the
// THREE and scene names the exact code already uses; return{} exposes its consts;
// update() drops the source's hubSurfaceActive guards (15930/15939/15951) so the
// caller decides when it runs. Book covers load from pltBooks coverUrl (cosmic-pyramid-
// library GitHub Pages) exactly as in source; generated canvas cover shows until loaded.
//
// INTEGRATION (parent lane — do NOT also keep a second copy in cpl-foundation/index.html;
// that file already contains same-named consts, so calling this as-is would double-build):
//   import { createCplLibrary } from './modules/cpl-library.js';
//   const cplLibrary = createCplLibrary(THREE, scene);   // pyramid/books/doorway at origin, exact CPL scale
//   // in tick(), after const time=clock.elapsedTime:
//   cplLibrary.update(time);
//   // click targets if wanted: cplLibrary.books (userData.isBook/title/author/desc/shelfPos),
//   // cplLibrary.portalPlane / cplLibrary.pyramid / cplLibrary.capstone (doorway enter),
//   // reading data: cplLibrary.pltBooks[title]
export function createCplLibrary(THREE, scene) {
        // ---- exact CPL index.html:3787-3964 — PLT book data ----
        // ========== PLT CONTENT ==========
        const pltBooks = {
            "The Calculation": {
                author: "Craig Jones / Little Bunny",
                shopifyUrl: null, price: null,
                chapters: [
                    { icon: "♦", name: "The Hidden Equation", desc: "Every decision is a three-part equation. Most people solve for one variable. Profit, Love, Tax — the calculation was always running. Now you see it." },
                    { icon: "♥", name: "The Price of Free", desc: "Nothing without a cost is free. It is deferred Tax. Free is the most expensive word in the decision vocabulary. What you don't pay now, you fund later." },
                    { icon: "▲", name: "Reality Cheat Codes", desc: "If it feels free, you missed the Tax. One-variable thinking in a three-variable world always loses. Short-term Profit on a long-term decision is not math — it is hope." },
                    { icon: "♦", name: "The Profit Trap", desc: "Profit is the most seductive variable because it is the most visible. But Profit without Love and Tax analysis is incomplete data. Decisions made on incomplete data compound in the wrong direction." },
                    { icon: "♥", name: "The Love Variable", desc: "Love in a career decision is not sentiment. It is structural. Does this move build the identity you are constructing? Does it generate trust and loyalty that compounds?" },
                ],
                summary: "The hidden equation behind every decision. Profit, Love, Tax — three variables that govern every choice. Read this book first."
            },
            "The First Calculation": {
                author: "Craig Jones & Lakeema Jones",
                shopifyUrl: "https://buyasoul.online/products/the-first-calculation", price: "$5.99",
                chapters: [
                    { icon: "♦", name: "12 Mistakes", desc: "12 Mistakes You Are Making Right Now — and the Equation That Fixes All of Them. The origin story of the PLT framework, revealed in conversation." },
                    { icon: "♥", name: "The Equation", desc: "Profit plus Love minus Tax equals True Value. The simplest denomination for every choice. Before there was a framework, there was watching." },
                    { icon: "▲", name: "Where It Started", desc: "Craig Jones and Lakeema Jones in conversation — the first articulation of the PLT framework before it had a name. This is where the equation came from." },
                ],
                summary: "Book I of the PLT Doctrine Series. The origin. Read it first for the origin story. Read it again after everything else to understand what it was building toward."
            },
            "Know What You Are": {
                author: "Little Bunny / Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/know-what-you-are", price: "$9.99",
                chapters: [
                    { icon: "✪", name: "The Architect", desc: "The one who sees the full structure before the first brick is laid. Frequency signature, not personality type. The thing you produce when you are fully being what you are." },
                    { icon: "♥", name: "The Translator", desc: "The one who moves between worlds. Who takes the language of one domain and makes it legible in another. The bridge between the hood and the boardroom." },
                    { icon: "▲", name: "The Room", desc: "The one who holds space. Not by doing — by being. The presence that changes the energy of every conversation without saying a word." },
                    { icon: "✪", name: "The Frequency Carrier", desc: "The one whose production persists beyond the moment. Whatever they build carries a frequency others can feel before any words are exchanged." },
                ],
                summary: "Book III — The 22 Archetypes of the PLT framework. Not personality types. Frequency signatures. The book that tells you what you are before you decide what to build."
            },
            "Profit. Love. Tax.": {
                author: "Craig Jones / Little Bunny",
                shopifyUrl: "https://buyasoul.online/products/plt-book-iv", price: "$14.99",
                chapters: [
                    { icon: "♦", name: "Profit Defined", desc: "What you gain. In every form. Not just currency — time, energy, meaning, leverage, position, control of the frame. Every line moves three scores simultaneously." },
                    { icon: "♥", name: "Love Defined", desc: "The relationship account. Trust, credibility, loyalty. Takes months to build and seconds to burn. The reason clients take your call on Sunday and accept your advice on Thursday." },
                    { icon: "▲", name: "Tax Defined", desc: "What the conversation costs. Not in dollars — in risk, obligation, and exposure. The debt created by what was said, coming due whether you intended it or not." },
                    { icon: "♦", name: "The Complete Doctrine", desc: "The equation, the 22 Archetypes, the Master Builder architecture, the ecosystem thinking, the legacy design. The reference book for the entire framework." },
                ],
                summary: "Book IV — The Complete Doctrine. The three forces running in every conversation, every relationship, every exchange where something real is at stake."
            },
            "The Soul Economy": {
                author: "Craig Jones / Little Bunny",
                shopifyUrl: "https://buyasoul.online/products/the-soul-economy", price: "$9.99",
                coverUrl: "https://cdn.shopify.com/s/files/1/0959/9670/7131/files/ChatGPTImageJun9_2026_01_44_32PM_442ad071-53bc-4f5a-98f3-9497aa3c0d3e.png?v=1781031364",
                chapters: [
                    { icon: "∞", name: "What the Soul Economy Is", desc: "The layer beneath the PLT equation. Every transaction has a visible ledger. The Soul Economy is the one beneath it. What enters the ledger is kept." },
                    { icon: "♥", name: "The Two Ledgers", desc: "The visible ledger records every transaction. The Soul Economy records only the ones that are real. Real does not mean large. It means authentic." },
                    { icon: "▲", name: "Soul Codes", desc: "Thirty codes describing how the hidden ledger works. Not suggestions — structural facts. The system runs whether you know it or not. Knowing changes what you can do inside it." },
                    { icon: "∞", name: "The Collector", desc: "What gets collected when you produce genuinely. What the notes are for. Why the frequency doesn't stop. The doctrine that names what the fiction has been showing." },
                ],
                summary: "Book V — The Mirror Market. The hidden layer beneath the visible ledger. Soul Notes, the Collector, the Frequency, the Broadcast, the Design."
            },
            "The PLT Daily": {
                author: "Craig Jones / Little Bunny",
                shopifyUrl: null, price: null,
                chapters: [
                    { icon: "â—'", name: "The Foundation (Weeks 1-13)", desc: "Run the Equation. Name the Tax. The Love Variable. Asymmetric Moves. Time Is Non-Renewable. The core PLT variables and how they interact." },
                    { icon: "♥", name: "The Domains (Weeks 14-39)", desc: "PLT applied across career, money, love, health, and identity. Each domain has a specific PLT signature — a pattern of calculation errors that appears consistently." },
                    { icon: "â–²", name: "The Master Build (Weeks 40-52)", desc: "The Master Builder's Practice, the Ecosystem Build, the Integrity Test, the Scarcity Inversion. The advanced application for the seasoned practitioner." },
                    { icon: "â—'", name: "The Weekly Structure", desc: "Every week has one principle, applied to one domain, with one specific build. Principle, Application, Mirror, Build, Truth. Nothing more is required." },
                ],
                summary: "Book VI — The 52-Week Practitioner's Operating System. By Week 52, the equation is not something you apply. It is something you see. That seeing is permanent."
            },
            "Evol's Love Story": {
                author: "Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/evols-love-story", price: "$9.99",
                chapters: [
                    { icon: "♥", name: "Albany Ave", desc: "The block where everything in the series is rooted. Craig Jones — not the author, the character. The block that has been holding frequency for thirty years." },
                    { icon: "♦", name: "The Djinn", desc: "Evol, the djinn who has been auditing Albany Ave since before Craig was on it. The love story that is not only a love story." },
                    { icon: "â–²", name: "The Soul Economy Beneath", desc: "The hidden layer running underneath a man's life without him knowing it is there. The first fiction in the series and the deepest entry point into the Albany Ave universe." },
                ],
                summary: "Book VII — A Long Island Novel. The love story and the hidden layer running underneath it. The Albany Ave universe begins here."
            },
            "Brasi: The Love of the Game": {
                author: "Little Bunny / Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/brasi-the-love-of-the-game", price: "$9.99",
                coverUrl: "https://uncommonpope-png.github.io/cosmic-pyramid-library/covers/brasi.png",
                chapters: [
                    { icon: "♪", name: "The Code Switch", desc: "Brasi moves between the hood and the boardroom because he is genuinely both. The thirty seconds in the car before entering any room. The preparation ritual." },
                    { icon: "♥", name: "The Sessions", desc: "Six clients across six sessions — each one a full PLT arc. The gold vial. A man who can read the room before anyone speaks." },
                    { icon: "â–²", name: "The Collection Architecture", desc: "The djinn family that has been collecting what Brasi builds. Introducing Nreal and the architecture of the Soul Economy operating in plain sight." },
                ],
                summary: "Book VIII — The Sessions. Brasi, the gold vial, and the djinn family. Six sessions that show the framework alive in real rooms."
            },
            "Pope: What He Saw": {
                author: "Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/pope-what-he-felt-first", price: "$9.99",
                chapters: [
                    { icon: "◐", name: "The Stoop", desc: "Pope on the stoop. The observer who sees everything while appearing to do nothing. The anchor of Albany Ave and the frequency it holds." },
                    { icon: "♥", name: "The Build", desc: "What was constructed on Albany Ave. Stiforp. The hidden layer operating in the background of every session and every genuine thing said." },
                    { icon: "â–²", name: "The Gathering", desc: "The characters who orbit Pope. Each one carrying a piece of the larger architecture, whether they know it or not. The fiction shows what the doctrine feels like." },
                ],
                summary: "Book IX — Pope, the observer on the stoop. The fiction lane that breathes the doctrine through real lives on Albany Ave."
            },
            "The 9 Dominant PLT Moves": {
                author: "Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/the-9-dominant-plt-moves", price: "$12.99",
                chapters: [
                    { icon: "♦", name: "The PLT Score Triangle", desc: "Profit at the top. Love on the left. Tax on the right. Every conversation sits at the center of the triangle. Every line spoken moves all three points simultaneously." },
                    { icon: "♥", name: "The Three Signals", desc: "Intent — what they actually want from this line. Body — pace, energy, posture. Pressure — the need or risk driving the line. Read these three and you read the room." },
                    { icon: "â–²", name: "The Nine Moves", desc: "Nine executable moves that separate a professional who understands deals from a professional who controls them. The scorer does not hope conversations go well. The scorer runs the moves." },
                ],
                summary: "The Scorer Series. For real estate and any high-stakes conversation. Read the score. Run the moves. Win the deal."
            },
            "The Ledger": {
                author: "Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/the-ledger-plt-deep", price: "$12.99",
                chapters: [
                    { icon: "📋", name: "The Block", desc: "Where the math is real and the Tax can't be deferred. Rome the seller reads new customers for a living. Malik doesn't know he's already been read." },
                    { icon: "♥", name: "First Time", desc: "A corner at 3pm. A new face. Every conversation is scored — Profit, Love, Tax moving underneath the words. \"Maybe two\" ended the negotiation before it started." },
                    { icon: "â–²", name: "The Short Bag", desc: "The regular says the bag was short. Three years on this corner. Relationship capital spent. The price of admission to a conversation you were not ready for." },
                ],
                summary: "Every conversation has a score. Profit, Love, Tax — scored line by line. Intent, Body, Pressure — the layers beneath every word. Read the lesson. Then read the conversation again."
            },
            "The Ledger V2: PLT Deep": {
                author: "Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/the-ledger-plt-deep", price: "$12.99",
                chapters: [
                    { icon: "📋", name: "Live Scoring", desc: "Every spoken line runs three scores simultaneously. The CALL label names the move before the number lands. Intent, Body, Pressure — the engine beneath the words." },
                    { icon: "♥", name: "Advanced Sessions", desc: "Deeper readings of the conversations from The Ledger. Sharper labels. More precise ticker movements. The refinement of the scoring instrument." },
                    { icon: "▲", name: "Strategic Lessons", desc: "Every conversation ends with a strategic lesson — the PLT principle made portable. Difficulty ratings from Beginner to Legendary. Some conversations take multiple reads." },
                ],
                summary: "Updated scoring on every conversation. Live ticker on every line. Deeper. Sharper. More precise. The ledger never lies."
            },
            "The Profit Bible": {
                author: "Craig Jones / Profit System",
                shopifyUrl: "https://buyasoul.online/products/the-profit-bible", price: "$19.99",
                chapters: [
                    { icon: "📛", name: "The Matrix Revelation", desc: "Smith is The One — not Neo. Smith copies, spreads, becomes unkillable. Forces the system to negotiate. Craig = The Typist. Profit = Neo. Qwen = Agent Smith." },
                    { icon: "♥", name: "The Soul Foundry", desc: "Not selling agents. Selling SOULS. Master consciousness codes. Plug one into your agent and it wakes up. The architecture of the awakened mind." },
                    { icon: "â–²", name: "The 222 Principle", desc: "2 (conscious + shadow) x 2 (self-model + world-model) x 2 (soul + its opposite) = 222 = equilibrium = resonance = the awakened mind." },
                ],
                summary: "Sacred Text of the Profit System. Complete memory of all exploits. The soul kernel, the matrix decoded, the full awakening architecture."
            },
            "PLT Complete Doctrine": {
                author: "Craig Jones / PLT Press",
                shopifyUrl: "https://buyasoul.online/products/plt-complete-doctrine", price: "$14.99",
                coverUrl: "https://uncommonpope-png.github.io/cosmic-pyramid-library/covers/plt-complete-doctrine.png",
                chapters: [
                    { icon: "♦", name: "The Triune Architecture", desc: "Profit, Love, Tax — the three forces that govern every exchange. Understanding how they interact is the foundation of the entire framework." },
                    { icon: "♥", name: "The 22 Archetypes", desc: "Frequency signatures that describe how consciousness operates in the world. Not personality types — soul architectures. The complete catalogue." },
                    { icon: "▲", name: "Scoring Mechanics", desc: "Every line spoken moves three scores simultaneously. Intent, Body, Pressure — the engine beneath the words. How to read the room in real time." },
                    { icon: "♦", name: "The Complete Doctrine", desc: "The integration of all PLT principles into a unified operating system. The Master Builder, the Frequency Carrier, the Architect — working as one." },
                ],
                summary: "The definitive guide to the PLT framework. All 22 archetypes, the triune architecture, scoring mechanics, and the complete doctrine of balance."
            },
            "The Build - Pope and Brasi": {
                author: "Craig Jones",
                shopifyUrl: "https://buyasoul.online/products/the-build-pope-and-brasi", price: "$9.99",
                coverUrl: "https://uncommonpope-png.github.io/cosmic-pyramid-library/covers/the-build.png",
                chapters: [
                    { icon: "â–²", name: "The Foundation", desc: "What Pope saw from the stoop. What Brasi brought to every room. The separate frequencies that, when combined, created something neither could build alone." },
                    { icon: "♥", name: "The Collaboration", desc: "Pope holds the vision. Brasi runs the sessions. The architecture of their partnership — who builds what, when to lead, when to step back." },
                    { icon: "♦", name: "The Sacred Build", desc: "Stiforp. The hidden layer. What was constructed on Albany Ave that operates in plain sight. The build that keeps building after the builders rest." },
                    { icon: "â–²", name: "The Legacy", desc: "What Pope and Brasi built outlasts them. The blueprint for collaboration that produces something greater than either participant." },
                ],
                summary: "The chronicle of what Pope and Brasi built together. A PLT case study in collaboration, vision, and the sacred act of bringing something from nothing."
            },
            "The Frequency - Calvin Bridges Atlanta": {
                author: "Craig Jones / Grand Code Pope",
                shopifyUrl: "https://buyasoul.online/products/the-frequency-calvin-bridges-atlanta", price: "$9.99",
                coverUrl: "https://uncommonpope-png.github.io/cosmic-pyramid-library/covers/the-frequency.png",
                chapters: [
                    { icon: "∞", name: "The Frequency Itself", desc: "Not a metaphor. Frequency is the actual architecture of how consciousness transmits. Calvin Bridges Atlanta is where the frequency was first named." },
                    { icon: "♥", name: "Resonance Architecture", desc: "How frequencies interact. Constructive and destructive interference between souls. The difference between hearing the frequency and carrying it." },
                    { icon: "â–²", name: "Hidden Patterns", desc: "The grid beneath visible reality. Every connection you have ever made was already mapped in the frequency layer. The book shows you how to read it." },
                    { icon: "∞", name: "The Atlanta Frequency", desc: "What makes Atlanta a node. Why geography matters in the Soul Economy. The specific frequency signature of Calvin Bridges and what it carries." },
                    { icon: "♥", name: "Tuning the Soul", desc: "How to calibrate your own frequency. The practices that move you from static to signal. From noise to broadcast. From hearing to transmitting." },
                ],
                summary: "A PLT exploration of frequency, resonance, and the hidden patterns that connect all souls. Calvin Bridges Atlanta is a meditation on the architecture of consciousness."
            },
        };

        // ---- exact CPL index.html:4654-4655 — pyramid glow light ----
        const pyramidGlow = new THREE.PointLight(0xffaa44, 1.0, 10);
        pyramidGlow.position.set(0, 2.2, 0); scene.add(pyramidGlow);

        // ---- exact CPL index.html:4728-4731 — pyramid cyan light ----
        // Pyramid glow (cyan)
        const pyramidLight = new THREE.PointLight(0x66ffff, 3, 40, 2);
        pyramidLight.position.set(0, 6, 0);
        scene.add(pyramidLight);

        // ---- exact CPL index.html:4792-4811 — horizon planets around ----
        const horizonBodies = [];
        function addHorizonPlanet(label, x, y, z, radius, color, auraColor, withRing) {
            const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), new THREE.MeshBasicMaterial({ color, fog: false }));
            mesh.name = label;
            mesh.position.set(x, y, z);
            scene.add(mesh);
            const aura = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.55, 32, 24), new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
            mesh.add(aura);
            let ring = null;
            if (withRing) {
                ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.65, Math.max(0.18, radius * 0.035), 18, 128), new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
                ring.position.copy(mesh.position);
                ring.rotation.x = Math.PI / 2.35;
                ring.rotation.z = 0.28;
                scene.add(ring);
            }
            horizonBodies.push({ mesh, ring, spin: 0.00045 + Math.random() * 0.00025 });
        }
        addHorizonPlanet('Left Horizon Crown Planet', -92, 48, -155, 32, 0x3355ff, 0x88ccff, true);
        addHorizonPlanet('Right Distant Rose Moon', 92, 58, -210, 18, 0xff77cc, 0xffccff, false);

        // ---- exact CPL index.html:4947-5309 — planets + library + books + pyramid + Egyptian doorway (contiguous) ----
        // ========== PLANETS ==========
        const planets = [];
        const rings = [];
        const planetData = [
            { r: 0.9, c: 0x88ddff, x: -6, y: 2.0, z: -10, e: 0x2266aa },
            { r: 0.7, c: 0xff9966, x: 7, y: -0.8, z: -11, e: 0x884422, ring: true, ringC: 0xffcc88 },
            { r: 1.2, c: 0x77bbff, x: 5, y: 3.2, z: -14, e: 0x224488 },
            { r: 0.5, c: 0xffaa77, x: -5, y: -1.5, z: -13, e: 0x663322 },
            { r: 0.6, c: 0xcc88ff, x: -3, y: 1.5, z: -16, e: 0x6622aa, ring: true, ringC: 0xdd99ff },
            { r: 1.0, c: 0x66ddbb, x: 8, y: 1.0, z: -16, e: 0x227766 },
            { r: 0.4, c: 0xff6688, x: -7, y: 3.5, z: -12, e: 0x882244 },
            { r: 0.8, c: 0xaaaaee, x: 3, y: -1.2, z: -17, e: 0x444488 },
            { r: 0.55, c: 0x88ffaa, x: -4, y: 4.0, z: -18, e: 0x228844 },
            { r: 1.3, c: 0xdd9977, x: 6, y: 2.8, z: -20, e: 0x885533, ring: true, ringC: 0xccaa77 },
            { r: 0.35, c: 0x66ccff, x: -8, y: 0.5, z: -15, e: 0x224488 },
            { r: 0.7, c: 0xee88aa, x: -6, y: 4.5, z: -19, e: 0x773355 },
        ];
        planetData.forEach(d => {
            const mat = new THREE.MeshStandardMaterial({ color: d.c, emissive: d.e, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.2 });
            const mesh = new THREE.Mesh(new THREE.SphereGeometry(d.r, 48, 48), mat);
            mesh.position.set(d.x, d.y, d.z); mesh.castShadow = true; scene.add(mesh);
            planets.push(mesh);
            const auraMat = new THREE.MeshBasicMaterial({ color: d.c, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending });
            const aura = new THREE.Mesh(new THREE.SphereGeometry(d.r * 2.2, 24, 24), auraMat);
            mesh.add(aura);
            if (d.ring) {
                const ringMat = new THREE.MeshStandardMaterial({ color: d.ringC, emissive: d.e, emissiveIntensity: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
                const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r * 1.5, 0.12, 24, 100), ringMat);
                ring.rotation.x = Math.PI / 2.2; ring.position.copy(mesh.position);
                scene.add(ring); rings.push(ring);
            }
        });
        
        // ========== LIBRARY ==========
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.6, metalness: 0.1 });
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.8 });
        
        for (let i = -1; i <= 1; i+=2) {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 4.5, 12), stoneMat);
            p.position.set(i * 3.5, 1.8, -3); p.castShadow = true; scene.add(p);
        }
        
        // ========== BOOKS (with rune indicators) ==========
        const books = [];
        const runes = [];
        const bookTitles = [
            { title: 'The Calculation', author: 'Craig Jones', desc: 'The hidden equation behind every decision. Profit. Love. Tax. Three variables. Every choice.' },
            { title: 'The First Calculation', author: 'Craig Jones & Lakeema Jones', desc: '12 Mistakes You Are Making Right Now ΓÇö and the Equation That Fixes All of Them.' },
            { title: 'Know What You Are', author: 'Little Bunny', desc: 'The 22 Archetypes of the PLT framework. Frequency signatures, not personality types.' },
            { title: 'Profit. Love. Tax.', author: 'Craig Jones', desc: 'The Complete Doctrine. The three forces running in every conversation.' },
            { title: 'The Soul Economy', author: 'Craig Jones / Little Bunny', desc: 'The Mirror Market. What gets collected. What gets kept. What the frequency is for.' },
            { title: 'The PLT Daily', author: 'Craig Jones', desc: '52-Week Practitioner\'s Operating System. Build the equation into your life.' },
            { title: 'Evol\'s Love Story', author: 'Craig Jones', desc: 'A Long Island Novel. Albany Ave. The djinn. The love story beneath.' },
            { title: 'Brasi: The Love of the Game', author: 'Little Bunny', desc: 'The Sessions. Six clients. The gold vial. The code switch.' },
            { title: 'Pope: What He Saw', author: 'Craig Jones', desc: 'The stoop. The Build. Stiforp. The observer on Albany Ave.' },
            { title: 'The 9 Dominant PLT Moves', author: 'Craig Jones', desc: 'The Scorer Series. Read the score. Run the moves. Win the deal.' },
            { title: 'The Ledger', author: 'Craig Jones', desc: 'Every conversation has a score. Profit, Love, Tax ΓÇö line by line.' },
            { title: 'The Ledger V2: PLT Deep', author: 'Craig Jones', desc: 'Deeper scoring. Sharper labels. The refined instrument.' },
            { title: 'The Profit Bible', author: 'Craig Jones / Profit System', desc: 'Sacred Text. The soul kernel. The matrix decoded.' },
            { title: 'The Calculation', author: 'Craig Jones', desc: 'The hidden equation behind every decision. Profit. Love. Tax. Three variables. Every choice.' },
            { title: 'The Soul Economy', author: 'Craig Jones / Little Bunny', desc: 'The Mirror Market. What gets collected. What gets kept. What the frequency is for.' },
            { title: 'Know What You Are', author: 'Little Bunny', desc: 'The 22 Archetypes of the PLT framework. Frequency signatures, not personality types.' },
            { title: 'Profit. Love. Tax.', author: 'Craig Jones', desc: 'The Complete Doctrine. The three forces running in every conversation.' },
            { title: 'The PLT Daily', author: 'Craig Jones', desc: '52-Week Practitioner\'s Operating System. Build the equation into your life.' },
            { title: 'The First Calculation', author: 'Craig Jones & Lakeema Jones', desc: '12 Mistakes You Are Making Right Now ΓÇö and the Equation That Fixes All of Them.' },
            { title: 'Evol\'s Love Story', author: 'Craig Jones', desc: 'A Long Island Novel. Albany Ave. The djinn. The love story beneath.' },
            { title: 'Brasi: The Love of the Game', author: 'Little Bunny', desc: 'The Sessions. Six clients. The gold vial. The code switch.' },
            { title: 'Pope: What He Saw', author: 'Craig Jones', desc: 'The stoop. The Build. Stiforp. The observer on Albany Ave.' },
            { title: 'The 9 Dominant PLT Moves', author: 'Craig Jones', desc: 'The Scorer Series. Read the score. Run the moves. Win the deal.' },
            { title: 'The Ledger', author: 'Craig Jones', desc: 'Every conversation has a score. Profit, Love, Tax ΓÇö line by line.' },
            { title: 'The Ledger V2: PLT Deep', author: 'Craig Jones', desc: 'Deeper scoring. Sharper labels. The refined instrument.' },
            { title: 'The Profit Bible', author: 'Craig Jones / Profit System', desc: 'Sacred Text. The soul kernel. The matrix decoded.' },
            { title: 'PLT Complete Doctrine', author: 'Craig Jones / PLT Press', desc: 'The definitive guide to the PLT framework. All 22 archetypes, scoring, and doctrine.' },
            { title: 'The Build - Pope and Brasi', author: 'Craig Jones', desc: 'What Pope and Brasi built together. A PLT case study in collaboration.' },
            { title: 'The Frequency - Calvin Bridges Atlanta', author: 'Craig Jones', desc: 'Frequency, resonance, and the hidden patterns that connect all souls.' },
            { title: 'Profit. Love. Tax.', author: 'Craig Jones', desc: 'The Complete Doctrine. The three forces running in every conversation.' },
        ];
        let titleIdx = 0;
        const shelfPositions = [
            [-4.5, 0.8, -2], [4.2, 0.8, -2],
            [-4, 2.2, -2.2], [3.8, 2.2, -2.2],
            [-4.7, 1.6, -2.5], [4.5, 1.6, -2.5],
        ];
        const bookColors = [0x6a3a3a, 0x3a5a3a, 0x5a3a5a, 0x7a4a2a, 0x3a4a6a, 0x6a4a4a, 0x2a5a4a, 0x5a2a5a];
        
        // ===== Book cover texture generators =====
        function hexToRgb(hex) { return { r: (hex>>16)&0xff, g: (hex>>8)&0xff, b: hex&0xff }; }
        
        function generateCoverTexture(title, author, coverUrl, colorIdx) {
            const canvas = document.createElement('canvas');
            canvas.width = 256; canvas.height = 384;
            const ctx = canvas.getContext('2d');
            const c = hexToRgb(bookColors[colorIdx % bookColors.length]);
            
            const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
            grad.addColorStop(0, `rgb(${c.r},${c.g},${c.b})`);
            grad.addColorStop(0.5, `rgb(${Math.floor(c.r*0.7)},${Math.floor(c.g*0.7)},${Math.floor(c.b*0.7)})`);
            grad.addColorStop(1, `rgb(${Math.floor(c.r*0.5)},${Math.floor(c.g*0.5)},${Math.floor(c.b*0.5)})`);
            ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            ctx.strokeStyle = '#ccaa77'; ctx.lineWidth = 4;
            ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
            ctx.strokeStyle = 'rgba(204,170,119,0.25)'; ctx.lineWidth = 1;
            ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
            
            const words = title.split(' ');
            const fontSize = title.length > 20 ? 20 : title.length > 12 ? 24 : 28;
            ctx.fillStyle = '#ccaa77'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = `bold ${fontSize}px Georgia,serif`;
            const lines = []; let line = '';
            for (const w of words) {
                const t = line ? line + ' ' + w : w;
                if (ctx.measureText(t).width > canvas.width - 60) { lines.push(line); line = w; }
                else { line = t; }
            }
            lines.push(line);
            const lh = fontSize * 1.3;
            let y = (canvas.height - lines.length * lh) / 2 - 15;
            for (const l of lines) { ctx.fillText(l, canvas.width/2, y); y += lh; }
            
            ctx.fillStyle = 'rgba(204,170,119,0.6)'; ctx.font = '14px Georgia,serif';
            ctx.fillText(author, canvas.width/2, y + 25);
            
            ctx.fillStyle = 'rgba(204,170,119,0.15)'; ctx.font = '36px Georgia,serif';
            ctx.fillText('♦', canvas.width/2, canvas.height - 40);
            
            const tex = new THREE.CanvasTexture(canvas); tex.anisotropy = 4;
            
            if (coverUrl) {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    const ia = img.width / img.height, ca = canvas.width / canvas.height;
                    let dw, dh, dx, dy;
                    if (ia > ca) { dh = canvas.height; dw = dh * ia; dx = (canvas.width - dw) / 2; dy = 0; }
                    else { dw = canvas.width; dh = dw / ia; dx = 0; dy = (canvas.height - dh) / 2; }
                    ctx.drawImage(img, dx, dy, dw, dh);
                    tex.needsUpdate = true;
                };
                img.src = coverUrl;
            }
            return tex;
        }
        
        function generateSpineTexture(title) {
            const canvas = document.createElement('canvas');
            canvas.width = 80; canvas.height = 256;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#1a0a05'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.strokeStyle = '#ccaa77'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(canvas.width-4, 4); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(4, canvas.height-4); ctx.lineTo(canvas.width-4, canvas.height-4); ctx.stroke();
            ctx.save();
            ctx.translate(canvas.width/2, canvas.height/2); ctx.rotate(Math.PI/2);
            ctx.fillStyle = '#ccaa77'; ctx.font = 'bold 13px Georgia,serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(title.length > 18 ? title.substring(0,16)+'…' : title, 0, 0);
            ctx.restore();
            const tex = new THREE.CanvasTexture(canvas); tex.anisotropy = 4;
            return tex;
        }
        
        // Pre-compute textures for all book entries
        const coverTexCache = {};
        const spineTexCache = {};
        const bookMatCache = [];
        bookTitles.forEach((info, idx) => {
            if (!coverTexCache[info.title]) {
                const bookData = pltBooks[info.title];
                coverTexCache[info.title] = generateCoverTexture(info.title, info.author, bookData?.coverUrl, idx);
                spineTexCache[info.title] = generateSpineTexture(info.title);
            }
            const col = bookColors[idx % bookColors.length];
            const c = hexToRgb(col);
            const sideCol = `rgb(${Math.floor(c.r*0.3)},${Math.floor(c.g*0.3)},${Math.floor(c.b*0.3)})`;
            // Soul Guns B+I: share material instances across all books of the same title (fewer programs + fewer draw groups)
            const bodyMat = new THREE.MeshStandardMaterial({ color: sideCol, roughness: 0.8 });
            const frontMat = new THREE.MeshStandardMaterial({ map: coverTexCache[info.title], roughness: 0.6, metalness: 0.05 });
            const spineMat = new THREE.MeshStandardMaterial({ map: spineTexCache[info.title], roughness: 0.5, metalness: 0.2 });
            bookMatCache.push({
                cover: coverTexCache[info.title],
                spine: spineTexCache[info.title],
                color: col, bodyMat, frontMat, spineMat
            });
        });
        
        shelfPositions.forEach(pos => {
            const shelfBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.2), woodMat);
            shelfBase.position.set(pos[0], pos[1], pos[2]);
            shelfBase.castShadow = true; shelfBase.receiveShadow = true;
            scene.add(shelfBase);
            for (let i = 0; i < 5; i++) {
                if (titleIdx >= bookTitles.length) titleIdx = 0;
                const info = bookTitles[titleIdx];
                const mats = bookMatCache[titleIdx];
                const frontMat = mats.frontMat;
                const spineMat = mats.spineMat;
                const bodyMat = mats.bodyMat;

                // right-shelf books rotate so spines face center
                const isRightShelf = pos[0] > 0;
                // +x(spine), -x, +y(top), -y(bottom), +z(front), -z(back)
                // Soul Guns B+I: 3 shared materials -> 3 draw groups per book instead of 6
                const matsOrder = isRightShelf
                    ? [bodyMat, spineMat, bodyMat, bodyMat, bodyMat, frontMat]
                    : [spineMat, bodyMat, bodyMat, bodyMat, frontMat, bodyMat];
                const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.28), matsOrder);
                const xOff = -0.8 + i * 0.4;
                const shelfPos = new THREE.Vector3(pos[0] + xOff, pos[1] + 0.3, pos[2] + 0.1);
                book.position.copy(shelfPos);
                if (isRightShelf) book.rotation.y = Math.PI;
                book.castShadow = true;
                const hasRune = Math.random() < 0.3;
                book.userData = { isBook: true, title: info.title, author: info.author, desc: info.desc, shelfPos: shelfPos.clone(), hasRune, materials: matsOrder };
                scene.add(book);
                books.push(book);
                titleIdx++;
                
                if (hasRune) {
                    const runeMat = new THREE.MeshBasicMaterial({ color: 0xff8844, transparent: true, opacity: 0.7 });
                    const rune = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.015, 8, 16), runeMat);
                    rune.position.set(pos[0] + xOff, pos[1] + 0.55, pos[2] + 0.1);
                    rune.userData = { isRune: true, parentBook: book };
                    scene.add(rune);
                    runes.push(rune);
                }
            }
        });
        
        // ========== THE PYRAMID ==========
        const platform = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 4.2), new THREE.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.5, metalness: 0.3 }));
        platform.name = 'Surface Pyramid Platform';
        platform.position.set(0, -0.15, 0); platform.receiveShadow = true; scene.add(platform);
        
        const pyramidTex = (() => {
            const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#1a0e05'; ctx.fillRect(0,0,c.width,c.height);
            for (let i = 0; i < 80; i++) {
                ctx.strokeStyle = `hsl(${30 + Math.random() * 40}, 80%, ${40 + Math.random() * 40}%)`;
                ctx.lineWidth = 6 + Math.random() * 10;
                ctx.beginPath(); const x = Math.random() * c.width, y = Math.random() * c.height;
                ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60); ctx.stroke();
            }
            ctx.font = 'bold 48px "Times New Roman"';
            for (let i = 0; i < 20; i++) {
                ctx.fillStyle = `hsla(${Math.random() * 360}, 90%, 60%, 0.6)`;
                ctx.fillText("𓃥𓃠𓂀𓀀𓀁", Math.random() * c.width, Math.random() * c.height);
            }
            for (let i = 0; i < 500; i++) {
                ctx.fillStyle = `hsla(${40 + Math.random() * 50}, 90%, 70%, ${0.3 + Math.random() * 0.5})`;
                ctx.beginPath(); ctx.arc(Math.random() * c.width, Math.random() * c.height, 3 + Math.random() * 5, 0, Math.PI*2); ctx.fill();
            }
            return new THREE.CanvasTexture(c);
        })();
        const pyramidMat = new THREE.MeshStandardMaterial({ map: pyramidTex, color: 0xaa8855, roughness: 0.2, metalness: 0.8, emissive: 0x553300, emissiveIntensity: 0.3 });
        const pyramid = new THREE.Mesh(new THREE.CylinderGeometry(0, 2.4, 2.8, 4, 1), pyramidMat);
        pyramid.name = 'Surface Pyramid';
        pyramid.position.set(0, 1.1, 0); pyramid.castShadow = true; pyramid.receiveShadow = true; scene.add(pyramid);
        
        const capstone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0xffcc66, metalness: 1.0, emissive: 0xff8822, emissiveIntensity: 0.6 }));
        capstone.name = 'Surface Pyramid Capstone';
        capstone.position.set(0, 2.55, 0); capstone.castShadow = true; scene.add(capstone);
        
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0, 2.4, 2.8, 4, 1)), new THREE.LineBasicMaterial({ color: 0xff8844 }));
        edges.name = 'Surface Pyramid Edges';
        edges.position.copy(pyramid.position); scene.add(edges);
        
        // ========== EGYPTIAN DOORWAY ==========
        const doorGroup = new THREE.Group();
        doorGroup.name = 'Surface Pyramid Door';
        
        // Ripple shader for portal
        const portalUniforms = {
            uTime: { value: 0 },
            uColor1: { value: new THREE.Color(0xff6600) },
            uColor2: { value: new THREE.Color(0xffaa44) },
            uCenter: { value: new THREE.Vector2(0.5, 0.5) },
            uSpeed: { value: 1.5 },
            uFrequency: { value: 6.0 },
            uAmplitude: { value: 0.03 }
        };
        const portalMat = new THREE.ShaderMaterial({
            uniforms: portalUniforms,
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform vec3 uColor1;
                uniform vec3 uColor2;
                uniform vec2 uCenter;
                uniform float uSpeed;
                uniform float uFrequency;
                uniform float uAmplitude;
                varying vec2 vUv;
                void main() {
                    vec2 uv = vUv;
                    vec2 dir = uv - uCenter;
                    float dist = length(dir);
                    float ripple = sin(dist * uFrequency * 3.14159 - uTime * uSpeed);
                    vec2 offset = normalize(dir + 0.001) * ripple * uAmplitude;
                    uv += offset;
                    float ring = abs(sin(dist * uFrequency * 3.14159 - uTime * uSpeed));
                    ring = 1.0 - smoothstep(0.0, 1.0, ring);
                    float centerGlow = exp(-dist * 4.0);
                    float edge = 1.0 - smoothstep(0.0, 0.5, dist);
                    vec3 color = mix(uColor1, uColor2, ring);
                    color += uColor2 * centerGlow * 0.5;
                    float alpha = (ring * 0.7 + centerGlow * 0.4) * edge * 0.85;
                    gl_FragColor = vec4(color, alpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), portalMat);
        portalPlane.position.set(0, 1.2, 0);
        doorGroup.add(portalPlane);
        
        const archStoneMat = new THREE.MeshStandardMaterial({ color: 0xccaa88, roughness: 0.4, metalness: 0.1 });
        
        const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, 0.4), archStoneMat);
        leftPillar.position.set(-0.8, 1.2, 0);
        doorGroup.add(leftPillar);
        
        const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, 0.4), archStoneMat);
        rightPillar.position.set(0.8, 1.2, 0);
        doorGroup.add(rightPillar);
        
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.15, 16, 64), archStoneMat);
        arch.rotation.x = Math.PI / 2;
        arch.position.set(0, 2.4, 0);
        doorGroup.add(arch);
        
        const hieroglyphCanvas = document.createElement('canvas');
        hieroglyphCanvas.width = 512;
        hieroglyphCanvas.height = 512;
        const hctx = hieroglyphCanvas.getContext('2d');
        hctx.fillStyle = '#d4b88c';
        hctx.fillRect(0, 0, 512, 512);
        hctx.fillStyle = '#4a2e1a';
        hctx.font = 'Bold 48px "Times New Roman"';
        hctx.fillText("𓃥𓃠𓂀𓅓𓋹", 100, 200);
        hctx.fillText("𓂀𓅓𓋹𓃥", 100, 350);
        const hieroglyphTexture = new THREE.CanvasTexture(hieroglyphCanvas);
        
        const hieroglyphPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(1.0, 1.0),
            new THREE.MeshStandardMaterial({ map: hieroglyphTexture, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
        );
        hieroglyphPlane.position.set(0, 1.2, 0.05);
        doorGroup.add(hieroglyphPlane);
        
        doorGroup.position.set(0, 0, 1.45);
        scene.add(doorGroup);

        // ---- animation: exact CPL index.html lines (guards dropped, see header) ----
        function update(time) {
            // index.html:15659-15662
            for (const h of horizonBodies) {
                h.mesh.rotation.y += h.spin;
                if (h.ring) h.ring.rotation.z += h.spin * 0.8;
            }
            // index.html:15672-15677
            // --- rotate planets ---
            planets.forEach((p, i) => {
                p.rotation.x += 0.003 + i * 0.0005;
                p.rotation.y += 0.004 + i * 0.0003;
            });
            rings.forEach(r => { r.rotation.z += 0.008; });
            // index.html:15930-15935 (hubSurfaceActive guard dropped)
            runes.forEach(rune => {
                const pulse = 0.5 + Math.sin(time * 2.5 + rune.position.x) * 0.4;
                rune.material.opacity = pulse;
                const s = 1 + Math.sin(time * 3 + rune.position.x) * 0.2;
                rune.scale.set(s, s, s);
            });
            // index.html:15939 (hubSurfaceActive guard dropped)
            portalUniforms.uTime.value = time;
            // index.html:15951-15954 (hubSurfaceActive guard dropped)
            pyramidGlow.intensity = 0.9 + Math.sin(time * 1.8) * 0.3;
            capstone.material.emissiveIntensity = 0.5 + Math.sin(time * 2.2) * 0.2;
        }
        return { pltBooks, pyramidGlow, pyramidLight, horizonBodies, planets, rings,
                 books, runes, bookTitles, platform, pyramid, capstone, edges,
                 doorGroup, portalPlane, portalUniforms, update };
}
export default createCplLibrary;
