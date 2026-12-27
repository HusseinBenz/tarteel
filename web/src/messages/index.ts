/* Adds the new strings to the dictionary of site/js/i18n.js, which stays the main one.
 * Imported once by main.tsx, before the first render. */
import { about } from "./about"
import { common } from "./common"
import { learn } from "./learn"
import { lesson } from "./lesson"
import { practice } from "./practice"
import { reference } from "./reference"
import { search } from "./search"
import { session } from "./session"
import { settings } from "./settings"
import { today } from "./today"

if (window.TarteelI18n) Object.assign(window.TarteelI18n.messages, common, today, learn, lesson, practice, session, reference, search, settings, about)
