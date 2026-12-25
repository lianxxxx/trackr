import { z } from "zod";

// Zod speeds itself up with eval, which our security policy blocks. Import z
// from here so that is always switched off.
z.config({ jitless: true });

export { z };
