// Helpers for LiveGame unit tests: a fake clock and a ready-made game.
import { LiveGame, type LiveGameOptions } from "../src/game/LiveGame.js";
import type { Deck } from "../src/types.js";

export function fakeClock() {
  let time = 1_000_000;
  let timers: { at: number; fn: () => void; cancelled: boolean }[] = [];
  return {
    now: () => time,
    setTimeout(fn: () => void, ms: number) {
      const timer = { at: time + ms, fn, cancelled: false };
      timers.push(timer);
      return () => {
        timer.cancelled = true;
      };
    },
    // Move time forward, firing any timers that are due.
    advance(ms: number) {
      time += ms;
      const due = timers.filter((t) => !t.cancelled && t.at <= time);
      timers = timers.filter((t) => !due.includes(t));
      due.forEach((t) => t.fn());
    },
  };
}

export const testDeck: Deck = {
  id: "d1",
  title: "Test Deck",
  topic: "Other",
  description: "",
  isDefault: true,
  ownerId: null,
  questions: [
    { id: "q1", text: "What is {player}'s favorite movie?", order: 1 },
    { id: "q2", text: "Where would {player} go on vacation?", order: 2 },
  ],
};

// A game with a host + the given extra players, all connected.
export function makeGame(extra: string[] = [], options: Partial<LiveGameOptions> = {}) {
  const clock = fakeClock();
  let changes = 0;
  const game = new LiveGame({
    roomCode: "ABCD",
    hostAdminId: "admin-1",
    deck: testDeck,
    clock,
    onChange: () => {
      changes++;
    },
    ...options,
  });
  const host = game.addPlayer("Host", "sock-host", true);
  if (!host.ok) throw new Error(host.error);
  const ids: Record<string, string> = { Host: host.playerId };
  for (const name of extra) {
    const result = game.addPlayer(name, `sock-${name}`);
    if (!result.ok) throw new Error(result.error);
    ids[name] = result.playerId;
  }
  return { game, clock, ids, changes: () => changes };
}
