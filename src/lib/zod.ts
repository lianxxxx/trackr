import { config } from "zod";

// Zod speeds itself up with eval, which our security policy blocks. Import from
// here so that is always switched off. Import it with `* as z`: that leaves out
// the error messages in 50 languages, which are most of its size.
config({ jitless: true });

export * from "zod";
