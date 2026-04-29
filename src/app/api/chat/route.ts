import { NextRequest } from "next/server";
import { format, addDays, startOfWeek, addWeeks } from "date-fns";

// ─── Mock conversation stages ─────────────────────────────────────────────────
// Each user message advances the stage. At stage 4+ we generate the calendar.
// Replace this entire file with the real Claude version once you have an API key.

const STAGE_RESPONSES: Record<number, string> = {
  1: `Thanks for sharing — that already gives me a solid picture of your week! 📚

Let me dig a little deeper:
- **Which classes do you find most demanding or time-consuming?** Those are the ones we'll build serious study blocks around.
- Are you working any hours right now (part-time job, campus job, internship) — or is it all academics this semester?`,

  2: `Got it, that's super helpful context! Sounds like you've got a lot on your plate.

A couple more quick things:
- **What's your natural energy rhythm?** Do you do your best work in the morning, afternoon, or evenings?
- **How long can you realistically focus** before you need a break? Be honest — 20 minutes, 45, 90?
- Any regular personal commitments outside classes? Gym, clubs, family, that kind of thing?`,

  3: `This is painting a really clear picture! One last question before I build your schedule:

**What's the #1 thing that throws your week off track?** Procrastination? Over-committing socially? Not sleeping enough? Last-minute cramming?

Knowing your biggest weak spot lets me bake in buffers so when life gets messy — and it always does — it doesn't spiral into chaos. 😄`,
};

// ─── Calendar generator ────────────────────────────────────────────────────────

function generateCalendarEvents() {
  const today = new Date();
  // Start from the Monday of the current week (or next Monday if weekend)
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });

  const events: object[] = [];
  let id = 1;

  const evt = (
    title: string,
    dateStr: string,
    startH: number,
    endH: number,
    color: string,
    category: string,
    notes = ""
  ) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    events.push({
      id: `evt_${id++}`,
      title,
      start: `${dateStr}T${pad(startH)}:00:00`,
      end: `${dateStr}T${pad(endH)}:00:00`,
      color,
      category,
      notes,
      isAllDay: false,
    });
  };

  for (let week = 0; week < 4; week++) {
    const ws = addWeeks(weekStart, week);
    const d = (offset: number) => format(addDays(ws, offset), "yyyy-MM-dd");

    // Mon 0 | Tue 1 | Wed 2 | Thu 3 | Fri 4 | Sat 5 | Sun 6

    // ── Classes ──────────────────────────────────────────────────────────────
    // MWF — Calculus II 9–10:15
    for (const off of [0, 2, 4]) {
      evt("MATH 201 — Calculus II", d(off), 9, 10, "blue", "academic", "Bring textbook");
    }
    // MWF — English Lit 11–12:15
    for (const off of [0, 2, 4]) {
      evt("ENGL 102 — Literature", d(off), 11, 12, "blue", "academic");
    }
    // TTh — Data Structures 10–11:30
    for (const off of [1, 3]) {
      evt("CS 301 — Data Structures", d(off), 10, 12, "blue", "academic", "Laptop required");
    }
    // TTh — Social Psychology 13–14:15
    for (const off of [1, 3]) {
      evt("PSYC 201 — Social Psychology", d(off), 13, 14, "teal", "academic");
    }

    // ── Study sessions ───────────────────────────────────────────────────────
    // CS study — Sun, Tue, Thu evenings
    for (const off of [6, 1, 3]) {
      evt("CS 301 Study Block", d(off), 19, 21, "purple", "academic", "Practice problems + review");
    }
    // Math study — Mon, Wed afternoons
    for (const off of [0, 2]) {
      evt("Math Study Session", d(off), 14, 16, "purple", "academic", "Problem sets");
    }
    // Weekend catch-up — Saturday morning
    evt("Weekly Study Catch-Up", d(5), 10, 12, "purple", "academic", "Review the whole week");

    // ── Exercise ─────────────────────────────────────────────────────────────
    for (const off of [0, 2, 4]) {
      evt("Gym 💪", d(off), 7, 8, "green", "health", "Cardio + weights");
    }

    // ── Work ─────────────────────────────────────────────────────────────────
    evt("Part-Time Work", d(5), 10, 15, "orange", "work", "Café shift");
    evt("Part-Time Work", d(6), 12, 16, "orange", "work", "Café shift");

    // ── Meals (just lunch as a reminder) ─────────────────────────────────────
    for (const off of [0, 1, 2, 3, 4]) {
      evt("Lunch Break 🍱", d(off), 12, 13, "gray", "personal");
    }

    // ── Social / Fun ─────────────────────────────────────────────────────────
    evt("Social Time 🎉", d(4), 19, 22, "pink", "social", "You earned it — go have fun");
    evt("Chill / Recharge 🛋️", d(6), 17, 19, "pink", "social");

    // ── Planning ─────────────────────────────────────────────────────────────
    evt("Weekly Planning", d(6), 9, 10, "gray", "personal", "Review week, set next week's priorities");
  }

  return { events };
}

// ─── Streaming helper ──────────────────────────────────────────────────────────

async function streamText(
  controller: ReadableStreamDefaultController,
  text: string,
  encoder: TextEncoder
) {
  // Chunk on word boundaries to simulate natural typing
  const words = text.split(/(\s+)/);
  for (const word of words) {
    if (!word) continue;
    await new Promise((r) => setTimeout(r, 18 + Math.random() * 22));
    controller.enqueue(encoder.encode(word));
  }
}

// ─── Route handler ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const { messages } = await req.json();

  const userMessages = (messages as Array<{ role: string; content: string }>).filter(
    (m) => m.role === "user"
  );
  const stage = userMessages.length;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        if (stage <= 3 && STAGE_RESPONSES[stage]) {
          await streamText(controller, STAGE_RESPONSES[stage], encoder);
        } else {
          // Generate the calendar
          const calendarData = generateCalendarEvents();
          const calendarJsonBlock = "```calendar-json\n" +
            JSON.stringify(calendarData, null, 2) +
            "\n```";

          const preamble =
            `I love it — I now have everything I need! Let me build your schedule... 🚀\n\n` +
            calendarJsonBlock +
            `\n\nHere's what I baked into your calendar for the **next 4 weeks**:\n\n` +
            `- 📘 **All classes blocked** with a quick buffer before each one\n` +
            `- 📖 **Study sessions** placed when your energy is highest (not just when free time appears)\n` +
            `- 💪 **Gym locked in at 7 AM** Mon/Wed/Fri — early mornings don't get stolen by other tasks\n` +
            `- 💼 **Work shifts protected** so they never bleed into your study windows\n` +
            `- 🎉 **Friday evenings free** for social time — non-negotiable rest matters\n` +
            `- 📋 **Sunday planning session** to keep the whole week from going sideways\n\n` +
            `**3 tips to make this work for real:**\n\n` +
            `1. **Treat study blocks like classes** — show up even when you don't feel like it. Starting is 80% of the battle.\n\n` +
            `2. **Use Sunday planning every week** to adjust the next week's events. Life changes — your calendar should too.\n\n` +
            `3. **Don't skip the fun blocks.** Burnout is the enemy of productivity, not rest. Protecting downtime keeps you going all semester.\n\n` +
            `Click any event to edit it, or drag it to a better time. This is your starting point — make it yours! 🎯`;

          await streamText(controller, preamble, encoder);
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}
