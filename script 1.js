(() => {
    "use strict";

    // Curated local sample of high-frequency breached/weak passwords.
    // Evaluated strictly in memory without network lookups.
    const COMMON_PASSWORDS = new Set([
        "123456",
        "12345678",
        "123456789",
        "1234567890",
        "password",
        "password1",
        "password123",
        "qwerty",
        "qwerty123",
        "abc123",
        "letmein",
        "welcome",
        "admin",
        "admin123",
        "root",
        "toor",
        "iloveyou",
        "monkey",
        "dragon",
        "baseball",
        "football",
        "master",
        "sunshine",
        "princess",
        "shadow",
        "superman",
        "passw0rd",
        "p@ssword",
        "p@ssw0rd",
        "trustno1",
        "changeme",
        "111111",
        "000000"
    ]);

    const KEYBOARD_AND_ALPHABET_SEQUENCES = [
        "0123456789",
        "abcdefghijklmnopqrstuvwxyz",
        "qwertyuiop",
        "asdfghjkl",
        "zxcvbnm"
    ];

    const IDLE_SUGGESTIONS = [
        {
            level: "info",
            text: "Use a unique passphrase of 4+ unrelated words or 14+ mixed characters."
        },
        {
            level: "info",
            text: "Avoid keyboard walks (e.g. qwerty), sequential numbers, names, or years."
        },
        {
            level: "info",
            text: "Never reuse passwords across sites; pair critical accounts with MFA."
        }
    ];

    const elements = {
        input: document.getElementById("password-input"),
        toggleBtn: document.getElementById("toggle-visibility"),
        eyeOpenIcon: document.getElementById("eye-open-icon"),
        eyeClosedIcon: document.getElementById("eye-closed-icon"),
        clearBtn: document.getElementById("clear-btn"),
        strengthBadge: document.getElementById("strength-badge"),
        scoreReadout: document.getElementById("score-readout"),
        meterTrack: document.querySelector(".meter-track"),
        meterFill: document.getElementById("meter-fill"),
        tierLabels: document.querySelectorAll(".meter-tiers span"),
        strengthSummary: document.getElementById("strength-summary"),
        lengthTierTag: document.getElementById("length-tier-tag"),
        charCount: document.getElementById("char-count"),
        entropyBits: document.getElementById("entropy-bits"),
        crackTime: document.getElementById("crack-time"),
        lengthBarFill: document.getElementById("length-bar-fill"),
        lengthFeedback: document.getElementById("length-feedback"),
        classesCount: document.getElementById("classes-count"),
        critLength: document.getElementById("crit-length"),
        critLower: document.getElementById("crit-lower"),
        critUpper: document.getElementById("crit-upper"),
        critNumber: document.getElementById("crit-number"),
        critSymbol: document.getElementById("crit-symbol"),
        patternAlert: document.getElementById("pattern-alert"),
        suggestionsList: document.getElementById("suggestions-list")
    };

    function hasSequentialRun(lowerValue) {
        if (lowerValue.length < 4) {
            return false;
        }
        for (const seq of KEYBOARD_AND_ALPHABET_SEQUENCES) {
            const reversed = seq.split("").reverse().join("");
            for (let i = 0; i <= seq.length - 4; i += 1) {
                const forwardChunk = seq.slice(i, i + 4);
                const reverseChunk = reversed.slice(i, i + 4);
                if (lowerValue.includes(forwardChunk) || lowerValue.includes(reverseChunk)) {
                    return true;
                }
            }
        }
        return false;
    }

    function hasRepeatedRun(value) {
        return /(.)\1{2,}/.test(value);
    }

    function hasYearPattern(value) {
        return /(?:19[5-9]\d|20[0-3]\d)/.test(value);
    }

    function isCommonPassword(lowerValue) {
        if (COMMON_PASSWORDS.has(lowerValue)) {
            return true;
        }
        const strippedBase = lowerValue.replace(/[!@#$%^&*0-9]+$/g, "");
        return strippedBase.length >= 4 && COMMON_PASSWORDS.has(strippedBase);
    }

    function formatCrackTime(entropyBits) {
        if (entropyBits <= 0) {
            return "\u2014";
        }
        // Conservative offline GPU brute-force estimate (~10^10 guesses/sec)
        const guessesPerSecond = 1e10;
        const averageSeconds = Math.pow(2, entropyBits - 1) / guessesPerSecond;

        if (averageSeconds < 1) {
            return "Instant (<1s)";
        }
        if (averageSeconds < 60) {
            return `${Math.round(averageSeconds)} sec`;
        }
        const minutes = averageSeconds / 60;
        if (minutes < 60) {
            return `${Math.round(minutes)} min`;
        }
        const hours = minutes / 60;
        if (hours < 24) {
            return `${Math.round(hours)} hrs`;
        }
        const days = hours / 24;
        if (days < 365) {
            return `${Math.round(days)} days`;
        }
        const years = days / 365.25;
        if (years < 1000) {
            return `${Math.round(years)} yrs`;
        }
        if (years < 1e6) {
            return `${Math.round(years / 1000)}k yrs`;
        }
        if (years < 1e9) {
            return `${Math.round(years / 1e6)}M yrs`;
        }
        return "Centuries+";
    }

    function getLengthAssessment(length) {
        if (length === 0) {
            return {
                tag: "0 chars",
                percent: 0,
                note: "Aim for at least 12 characters, or 16+ characters for high-value accounts."
            };
        }
        if (length < 8) {
            return {
                tag: `${length} chars (Critical)`,
                percent: Math.min(25, Math.round((length / 20) * 100)),
                note: "Under 8 characters can be cracked rapidly via brute force. Expand to 12+ characters."
            };
        }
        if (length < 12) {
            return {
                tag: `${length} chars (Basic)`,
                percent: Math.round((length / 20) * 100),
                note: "Meets legacy minimums, but 12\u201316+ characters provides substantially stronger protection."
            };
        }
        if (length < 16) {
            return {
                tag: `${length} chars (Good)`,
                percent: Math.round((length / 20) * 100),
                note: "Solid length. Adding a few more characters or using a 4-word passphrase boosts resilience."
            };
        }
        return {
            tag: `${length} chars (Strong)`,
            percent: 100,
            note: "Excellent length. Long passwords or random passphrases resist brute-force attacks."
        };
    }

    function evaluatePassword(password) {
        const length = password.length;

        if (length === 0) {
            return {
                empty: true,
                length: 0,
                score: 0,
                tier: "idle",
                tierLabel: "Awaiting Input",
                entropyBits: 0,
                crackTime: "\u2014",
                summary: "Enter a password above to evaluate length, character diversity, entropy, and predictable patterns.",
                lengthInfo: getLengthAssessment(0),
                criteria: {
                    length12: false,
                    lower: false,
                    upper: false,
                    number: false,
                    symbol: false
                },
                classesCount: 0,
                patternDetected: false,
                suggestions: IDLE_SUGGESTIONS
            };
        }

        const hasLower = /[a-z]/.test(password);
        const hasUpper = /[A-Z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        const hasSymbol = /[^a-zA-Z0-9\s]/.test(password);
        const hasSpace = /\s/.test(password);

        const classesCount = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;
        const lowerValue = password.toLowerCase();

        let poolSize = 0;
        if (hasLower) poolSize += 26;
        if (hasUpper) poolSize += 26;
        if (hasNumber) poolSize += 10;
        if (hasSymbol) poolSize += 32;
        if (hasSpace) poolSize += 1;
        if (poolSize === 0) poolSize = 26;

        const uniqueChars = new Set(password).size;
        const uniquenessRatio = uniqueChars / length;

        const common = isCommonPassword(lowerValue);
        const sequential = hasSequentialRun(lowerValue);
        const repeated = hasRepeatedRun(password);
        const yearMatch = hasYearPattern(password);
        const patternDetected = common || sequential || repeated || yearMatch;

        // Effective entropy adjusts for low character uniqueness and predictable patterns
        const diversityFactor = 0.5 + 0.5 * Math.min(1, uniquenessRatio * 1.15);
        let rawEntropy = length * Math.log2(poolSize) * diversityFactor;
        if (common) {
            rawEntropy = Math.min(rawEntropy, 14);
        } else {
            if (sequential) rawEntropy -= 12;
            if (repeated) rawEntropy -= 10;
            if (yearMatch) rawEntropy -= 8;
        }
        const entropyBits = Math.max(0, Math.round(rawEntropy));

        // Score calculation (0 - 100)
        let score = 0;
        score += Math.min(44, length * 2.75);
        score += classesCount * 11;
        if (length >= 12 && classesCount >= 3) score += 8;
        if (length >= 16) score += 8;
        if (uniquenessRatio >= 0.7 && length >= 8) score += 6;

        if (common) score = Math.min(score, 15);
        if (sequential) score -= 18;
        if (repeated) score -= 14;
        if (yearMatch) score -= 10;
        if (length < 8) score = Math.min(score, 34);
        if (classesCount === 1 && length < 14) score = Math.min(score, 38);

        score = Math.max(0, Math.min(100, Math.round(score)));

        let tier = "weak";
        let tierLabel = "Weak";
        let summary = "High risk: this password is too short or predictable against automated cracking.";

        if (score >= 75 && length >= 10 && !common) {
            tier = "strong";
            tierLabel = "Strong";
            summary = "Strong defense: good length and unpredictability against brute-force and dictionary attacks.";
        } else if (score >= 40 && length >= 8 && !common) {
            tier = "medium";
            tierLabel = "Medium";
            summary = "Moderate protection: usable baseline, but vulnerable to targeted or high-speed guessing without improvements.";
        }

        const suggestions = [];
        if (common) {
            suggestions.push({
                level: "warn",
                text: "Avoid commonly leaked passwords and simple variations (attackers test these first)."
            });
        }
        if (length < 12) {
            suggestions.push({
                level: "warn",
                text: `Increase length from ${length} to at least 12\u201316 characters; length is your strongest defense.`
            });
        }
        if (sequential) {
            suggestions.push({
                level: "warn",
                text: "Remove sequential patterns (such as 1234, abcd, or keyboard rows like qwerty)."
            });
        }
        if (repeated) {
            suggestions.push({
                level: "improve",
                text: "Avoid repeating the same character consecutively (e.g. aaa or 111)."
            });
        }
        if (yearMatch) {
            suggestions.push({
                level: "improve",
                text: "Avoid embedding years or dates, which dictionary tools guess early."
            });
        }
        if (!hasUpper) {
            suggestions.push({
                level: "improve",
                text: "Add uppercase letters (A\u2013Z) to expand the character search space."
            });
        }
        if (!hasLower) {
            suggestions.push({
                level: "improve",
                text: "Include lowercase letters (a\u2013z) for better character variety."
            });
        }
        if (!hasNumber) {
            suggestions.push({
                level: "improve",
                text: "Mix in non-sequential numbers (0\u20139) unpredictably inside the password."
            });
        }
        if (!hasSymbol) {
            suggestions.push({
                level: "improve",
                text: "Add special symbols (!@#$%^&*) or spaces to raise entropy."
            });
        }
        if (uniquenessRatio < 0.55 && length >= 8) {
            suggestions.push({
                level: "improve",
                text: "Too many repeated characters across the password; use more distinct characters or words."
            });
        }

        if (suggestions.length === 0) {
            suggestions.push({
                level: "good",
                text: "Great job! Keep this password unique to one account and store it in a trusted password manager."
            });
            suggestions.push({
                level: "good",
                text: "Enable Multi-Factor Authentication (MFA) for defense-in-depth."
            });
        } else if (tier === "strong") {
            suggestions.push({
                level: "good",
                text: "Strong baseline met. Ensure this password is never reused on another service."
            });
        }

        return {
            empty: false,
            length,
            score,
            tier,
            tierLabel,
            entropyBits,
            crackTime: formatCrackTime(entropyBits),
            summary,
            lengthInfo: getLengthAssessment(length),
            criteria: {
                length12: length >= 12,
                lower: hasLower,
                upper: hasUpper,
                number: hasNumber,
                symbol: hasSymbol
            },
            classesCount,
            patternDetected,
            suggestions
        };
    }

    function renderSuggestions(suggestions) {
        elements.suggestionsList.replaceChildren();
        for (const item of suggestions) {
            const li = document.createElement("li");
            li.className = `suggestion-item ${item.level}`;

            const icon = document.createElement("span");
            icon.className = "suggestion-icon";
            icon.setAttribute("aria-hidden", "true");
            icon.textContent = item.level === "good" ? "\u2713" : item.level === "warn" ? "!" : "\u203A";

            const message = document.createElement("span");
            message.textContent = item.text;

            li.append(icon, message);
            elements.suggestionsList.appendChild(li);
        }
    }

    function updateUI() {
        const value = elements.input.value;
        const result = evaluatePassword(value);

        elements.clearBtn.classList.toggle("hidden", result.empty);

        // Badge & meter
        elements.strengthBadge.textContent = result.tierLabel;
        elements.strengthBadge.className = `strength-badge badge-${result.tier}`;
        elements.scoreReadout.textContent = `${result.score} / 100`;
        elements.meterTrack.setAttribute("aria-valuenow", String(result.score));
        elements.meterFill.style.width = `${result.score}%`;
        elements.meterFill.className = "meter-fill";
        if (!result.empty) {
            elements.meterFill.classList.add(`level-${result.tier}`);
        }

        for (const label of elements.tierLabels) {
            const targetTier = label.getAttribute("data-tier");
            label.className = targetTier === result.tier ? `active-${result.tier}` : "";
        }

        elements.strengthSummary.textContent = result.summary;

        // Length analysis
        elements.lengthTierTag.textContent = result.lengthInfo.tag;
        elements.charCount.textContent = String(result.length);
        elements.entropyBits.textContent = String(result.entropyBits);
        elements.crackTime.textContent = result.crackTime;
        elements.lengthBarFill.style.width = `${result.lengthInfo.percent}%`;
        elements.lengthFeedback.textContent = result.lengthInfo.note;

        // Character composition
        elements.classesCount.textContent = `${result.classesCount} / 4 types`;
        elements.critLength.dataset.met = String(result.criteria.length12);
        elements.critLower.dataset.met = String(result.criteria.lower);
        elements.critUpper.dataset.met = String(result.criteria.upper);
        elements.critNumber.dataset.met = String(result.criteria.number);
        elements.critSymbol.dataset.met = String(result.criteria.symbol);

        // Pattern alert & mentor suggestions
        elements.patternAlert.classList.toggle("hidden", !result.patternDetected);
        renderSuggestions(result.suggestions);
    }

    function toggleVisibility() {
        const currentlyHidden = elements.input.type === "password";
        elements.input.type = currentlyHidden ? "text" : "password";
        elements.toggleBtn.setAttribute("aria-pressed", String(currentlyHidden));
        elements.toggleBtn.setAttribute("aria-label", currentlyHidden ? "Hide password" : "Show password");
        elements.toggleBtn.setAttribute("title", currentlyHidden ? "Hide password" : "Show password");
        elements.eyeOpenIcon.classList.toggle("hidden", currentlyHidden);
        elements.eyeClosedIcon.classList.toggle("hidden", !currentlyHidden);
        elements.input.focus();
    }

    function clearInput() {
        elements.input.value = "";
        updateUI();
        elements.input.focus();
    }

    elements.input.addEventListener("input", updateUI);
    elements.toggleBtn.addEventListener("click", toggleVisibility);
    elements.clearBtn.addEventListener("click", clearInput);

    // Ensure clean initial state on load (even if browser restores form state)
    elements.input.value = "";
    updateUI();
})();
