// node --test test/research.test.mjs
import ext, { buildBrief } from "../src/research.ts";

let assertions = 0;
function assert(cond, msg) {
  assertions++;
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

function makeFakePi(tools = ["web_search", "web_read"]) {
  return {
    getAllTools: () => tools.map((name) => ({ name })),
    commands: {},
    handlers: {},
    entries: [],
    registerCommand(name, opts) {
      this.commands[name] = opts;
    },
    on(name, fn) {
      this.handlers[name] = fn;
    },
    appendEntry(customType, data) {
      this.entries.push({ type: "custom", customType, data });
    },
    sent: [],
    sendUserMessage(content, options) {
      this.sent.push({ content, options });
    },
  };
}

function makeFakeCtx(entries = []) {
  return {
    sessionManager: {
      getBranch() {
        return entries;
      },
    },
    ui: {
      notes: [],
      inputs: [],
      inputResult: undefined,
      notify(t, level) {
        this.notes.push({ t, level });
      },
      async input(title, placeholder) {
        this.inputs.push({ title, placeholder });
        return this.inputResult;
      },
    },
  };
}

async function main() {
  // a. default export is a function
  assert(typeof ext === "function", "default export should be a function");

  // b. ext(fakePi) registers "research" command
  const pi = makeFakePi();
  ext(pi);
  assert("research" in pi.commands, 'command key "research" registered');
  const cmd = pi.commands.research;
  assert(typeof cmd.description === "string" && cmd.description.length > 0, "description is non-empty string");
  assert(typeof cmd.handler === "function", "handler is a function");

  // c. buildBrief content
  const brief = buildBrief("x");
  assert(brief.includes("DEEP RESEARCH TASK: x"), "brief contains 'DEEP RESEARCH TASK: x'");
  assert(brief.includes("web_search"), "brief mentions web_search");
  assert(brief.includes("web_read"), "brief mentions web_read");
  assert(brief.includes("at least 5"), "brief says at least 5 searches");
  assert(brief.includes("at least 8"), "brief says at least 8 pages read");
  for (const h of ["## Answer", "## Key findings", "## Contradictions & uncertainty", "## Sources", "## Gaps & follow-up questions"]) {
    assert(brief.includes(h), `brief contains heading ${JSON.stringify(h)}`);
  }

  // d. handler with args
  {
    const pi2 = makeFakePi();
    ext(pi2);
    const ctx = makeFakeCtx();
    await pi2.commands.research.handler(" what is X? ", ctx);
    assert(pi2.sent.length === 1, "exactly one message sent");
    const msg = pi2.sent[0];
    assert(msg.content.includes("DEEP RESEARCH TASK"), "sent content contains DEEP RESEARCH TASK");
    assert(msg.content.includes("what is X?"), "sent content contains trimmed query");
    assert(msg.options && msg.options.deliverAs === "followUp", 'options include deliverAs: "followUp"');
    const started = ctx.ui.notes.find((n) => n.level === "info" && typeof n.t === "string" && n.t.startsWith("Deep research started"));
    assert(started !== undefined, "info notify starting 'Deep research started'");
  }

  // e. handler with empty args, input cancelled
  {
    const pi3 = makeFakePi();
    ext(pi3);
    const ctx = makeFakeCtx(); // inputResult stays undefined
    await pi3.commands.research.handler("", ctx);
    assert(pi3.sent.length === 0, "no message sent when research cancelled");
    const cancelled = ctx.ui.notes.find((n) => n.level === "info" && n.t === "Research cancelled");
    assert(cancelled !== undefined, "'Research cancelled' info notify");
    assert(ctx.ui.inputs.length === 1, "input called exactly once");
    assert(ctx.ui.inputs[0].title === "Research question:", 'input title is "Research question:"');
    assert(ctx.ui.inputs[0].placeholder === "", 'input placeholder is ""');
  }

  // f. handler with empty args, user provides input
  {
    const pi4 = makeFakePi();
    ext(pi4);
    const ctx = makeFakeCtx();
    ctx.ui.inputResult = "  Y?  ";
    await pi4.commands.research.handler("", ctx);
    assert(pi4.sent.length === 1, "one message sent when input provided");
    assert(pi4.sent[0].content.includes("Y?"), "sent content contains trimmed input query");
  }

  // g. handler with whitespace-only input → research cancelled
  {
    const pi5 = makeFakePi();
    ext(pi5);
    const ctx = makeFakeCtx();
    ctx.ui.inputResult = "   ";
    await pi5.commands.research.handler("", ctx);
    assert(pi5.sent.length === 0, "no message sent for whitespace-only input");
    const cancelled = ctx.ui.notes.find((n) => n.level === "info" && n.t === "Research cancelled");
    assert(cancelled !== undefined, "'Research cancelled' info notify for whitespace-only input");
  }

  // h. handler appends a "research-session" entry marking the session
  {
    const pi6 = makeFakePi();
    ext(pi6);
    const ctx = makeFakeCtx();
    await pi6.commands.research.handler("  Z?  ", ctx);
    assert(pi6.entries.length === 1, "exactly one session entry appended");
    const entry = pi6.entries[0];
    assert(entry.type === "custom", "entry type is 'custom'");
    assert(entry.customType === "research-session", 'entry customType is "research-session"');
    assert(typeof entry.data === "object" && entry.data !== null && entry.data.query === "Z?", "entry data contains the trimmed query");
  }

  // i. "before_agent_start" handler exists and is registered via pi.on
  {
    const pi7 = makeFakePi();
    ext(pi7);
    assert(typeof pi7.handlers.before_agent_start === "function", "pi.on registered a 'before_agent_start' handler");
    const handler = pi7.handlers.before_agent_start;

    // marked session → guidance injected into sections
    {
      const markedCtx = makeFakeCtx([{ type: "custom", customType: "research-session" }]);
      const event = { systemPromptOptions: { sections: {} } };
      await handler(event, markedCtx);
      const section = event.systemPromptOptions.sections["research-session"];
      assert(typeof section === "string", "sections['research-session'] is set to a string");
      const lower = section.toLowerCase();
      assert(lower.includes("follow-up"), "guidance mentions 'follow-up'");
      assert(lower.includes("web_search"), "guidance mentions 'web_search'");
      assert(lower.includes("web_read"), "guidance mentions 'web_read'");
      assert(lower.includes("judgment"), "guidance mentions 'judgment'");
      assert(lower.includes("agent"), "guidance mentions 'Agent'");
      assert(lower.includes("sub-agent"), "guidance mentions 'sub-agent'");
    }

    // unmarked session (no entries) → sections untouched
    {
      const emptyCtx = makeFakeCtx([]);
      const event = { systemPromptOptions: { sections: {} } };
      await handler(event, emptyCtx);
      assert(!("research-session" in event.systemPromptOptions.sections), "unmarked session: sections['research-session'] not set");
    }

    // unmarked session (entries without the customType) → sections untouched
    {
      const otherCtx = makeFakeCtx([{ type: "custom", customType: "something-else" }]);
      const event = { systemPromptOptions: { sections: {} } };
      await handler(event, otherCtx);
      assert(!("research-session" in event.systemPromptOptions.sections), "other customType present: sections['research-session'] not set");
    }
  }

  // j. without the web tools it says so and sends nothing
  {
    const pi8 = makeFakePi(["web_search"]);
    ext(pi8);
    const ctx = makeFakeCtx();
    await pi8.commands.research.handler("x", ctx);
    assert(pi8.sent.length === 0 && pi8.entries.length === 0, "nothing sent without web_read");
    assert(ctx.ui.notes[0].level === "error" && ctx.ui.notes[0].t.includes("needs the web_read tool"), "says which tool is missing");
  }

  console.log(`PASS (${assertions} assertions)`);
}

main().then(() => {}, (err) => {
  console.error(String(err && err.stack ? err.stack : err));
  process.exitCode = 1;
});
