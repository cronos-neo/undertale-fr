export function cleanGML(text) {
    if (!text) return "";
    let s = text;
    // Square bracket tags \[...]
    s = s.replace(/\\\[[A-Za-z0-9_]+\]/g, "");
    // All backslash control tags like \\TS, \\F0, \E0, \T0, \W, \R, \Y, etc.
    s = s.replace(/\\[A-Za-z0-9_]+/g, "");
    // Any remaining stray backslashes
    s = s.replace(/\\+/g, "");
    // Speed/delay tags ^1, ^2
    s = s.replace(/\^\d+/g, "");
    // GML linebreaks and end-of-dialogue delimiters
    s = s.replace(/[%/&]/g, " ");
    // Bullet points, asterisks, formatting tildes
    s = s.replace(/[*~]/g, " ");
    return s.trim();
}
export function hasTranslatableContent(text) {
    const cleaned = cleanGML(text);
    return /[a-zA-Z\u00C0-\u024F]/.test(cleaned);
}
