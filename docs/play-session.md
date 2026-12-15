# RC Crate command boundary

`PlaySession` connects the persistent economy to Alfred's actual renderer. It is the shared boundary for the local gameplay interface and future Sapphire commands. It selects and records a single award before invoking the renderer, never renders denied requests, never re-awards duplicate interactions, and returns a textual fallback if rendering fails.

Production wiring:

```ts
const session = new PlaySession(
  new CaseEconomy(new DocumentPlayerStore(db)),
  card => renderSpin(DEFAULT_WHEEL, card),
  error => logger.error({ error }, 'RC Crate render failed'),
);
```

The Discord adapter must acknowledge a real interaction before slow I/O, authenticate guild and member identity, and use the actual interaction snowflake. Post the animation attachment, wait the returned duration plus Alfred's reveal pause, then replace it with the original result. On any delivery failure, retain the committed award and provide its textual receipt where possible. Do not retry with a new interaction ID. Replayed results are labelled as recorded awards.

The local development UI is the next consumer of this boundary. It will keep one opening in flight, show the balance and collection, allow daily claims, and use the actual renderer. No forced replay, auto-open, bulk opening, currency purchases or redeemable prizes.

Tests in `tests/play-session.test.ts` exercise the command boundary with a controlled renderer. The real Sharp animation and DocumentDB adapters are independently validated by existing CI jobs. This is not yet a deployed Discord command or a playable web interface.
