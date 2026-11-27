// npm run build runs this before next build, so wrong settings fail a deploy before anything is built
// or migrated (SYS-46). It can't live in next.config.ts, since next typegen loads that file in the
// production build phase too, without settings.
import { stopOnWrongSettings } from "./settings";

stopOnWrongSettings();
