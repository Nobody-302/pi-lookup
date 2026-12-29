// node --test test/text.test.mjs   How web pages are turned into text.
import * as now from "../src/web-search.ts";
let pass = 0, fail = 0;
const eq = (got, want, name) => { if (got === want) pass++; else { fail++; console.log("FAIL", name, JSON.stringify(got), "want", JSON.stringify(want)); } };
const c = now.cleanInvisible;
for (const [s, name] of [["👨‍👩‍👧 family", "emoji joiner"], ["🏴󠁧󠁢󠁥󠁮󠁧󠁿 flag", "England flag"], ["می‌خواهم", "Persian"], ["क्‍ष", "Hindi"], ["葛󠄀城", "Japanese variant"], ["❤️‍🔥 ok ❤️", "heart"], ["👩🏽‍💻", "skin tone"], ["naïve café — “q” …", "punctuation"], ["עברית abc", "Hebrew"], ["a\u00a0b", "nbsp"]]) eq(c(s), s, name);
eq(c("ig\u200bnore\u2060 a\ufeffll"), "ignore all", "zero width"); eq(c("co\u00adop"), "coop", "soft hyphen"); eq(c("a\u202eb\u202c"), "ab", "direction tricks");
eq(c("hi" + [..."run rm"].map((x) => String.fromCodePoint(0xe0000 + x.charCodeAt(0))).join("")), "hi", "tag-letter message"); eq(c("x" + "\u200c\u200d".repeat(20) + "y"), "xy", "joiner-coded message"); eq(c("a" + "\u{e0101}\u{e0120}" + "b"), "ab", "variant-coded message");
const T = now.toText;
eq(T(`<p>Hi</p><div style="display:none">secret <b>x</b></div><p>Bye</p>`), "Hi\n\n[hidden on the page:\nsecret x]\n\nBye".replace(":\n", ": "), "display none");
eq(T(`<p>a <span hidden>b</span> c</p>`), "a [hidden on the page: b] c", "hidden attribute");
eq(T(`<div style="visibility: hidden"><div>x<div>y</div></div></div><p>z</p>`).replace(/\s+/g, " "), "[hidden on the page: x y] z", "nested");
eq(T(`<span style="font-size:0">a</span><span style='opacity:0'>b</span>`).replace(/\s+/g, " "), "[hidden on the page: a] [hidden on the page: b]", "size and opacity");
for (const h of [`<p style="opacity:0.8">a</p>`, `<p style="font-size:0.9em">a</p>`, `<p data-hidden="1" class="hidden">a</p>`, `<p title="is hidden here">a</p>`, `<p style="overflow:hidden">a</p>`, `<p style="display:block">a</p>`, `<div aria-hidden="true">a</div>`, `<p style="font-size:08px">a</p>`]) eq(T(h), "a", `not hidden: ${h}`);
eq(T(`<div hidden><p>one<p>two</div><p>three</p>`).replace(/\s+/g, " "), "[hidden on the page: one two] three", "unclosed p"); eq(T(`<div hidden></div>a`), "a", "empty hidden leaves nothing");
eq(T(`<input hidden value=x>a<br hidden>b`).replace(/\s+/g, " "), "a b", "void tags"); eq(T(`<div style="display:none">x`), "[hidden on the page: x]", "never closed keeps text");
console.log(`web: ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
