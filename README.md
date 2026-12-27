# speak-up

An app that helps 5–7 year olds start reading English, with instructions in Urdu. Children hear letter sounds, build and read short words, and practise saying them aloud. Everything stays on the device: no accounts, no server.

**Not ready for children yet.** Letter sounds currently use text-to-speech, which gets single sounds wrong, and the Urdu is an unchecked draft.

## Run it

```
npm install
npm start        # scan the QR code with Expo Go, or press w for the browser
npm test
npm run typecheck
```

## Where things are

- `src/lesson/content.ts`: sounds, words, pictures and Urdu prompts
- `src/lesson/engine.ts`: what comes next, and when a new sound unlocks
- `src/audio/recordings.ts`: where to add human recordings
- `src/exercises/`, `src/screens/`: what the child and parent see
- `docs/pilot-kit.md`: parent interview questions and reading check

## How it adapts

A sound is "going well" after at least 4 tries with 75% right first time, over its last 6 tries. A new sound unlocks when all current ones are going well. Weaker sounds come up more often. Speaking is never scored.
