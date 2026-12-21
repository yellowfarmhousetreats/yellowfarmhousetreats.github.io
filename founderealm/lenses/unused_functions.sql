-- caption: Functions defined in the site's own JavaScript or the pages' inline scripts that nothing calls, hands over or names in a handler: file, line, name.
-- caveat: By name, across every file: a function called only under another of its name elsewhere still counts as used. Minified copies (*.min.js) are left out as definitions and kept as callers.
-- caveat: Its goal is 0. A name set as a handler by a string Lens does not read (eval, a handler built from parts) stays here; check its source before removing it.
WITH defined AS (
  SELECT DISTINCT file, line, name FROM tag
  WHERE kind IN ('definition.function', 'definition.method') AND file NOT LIKE '%.min.js' AND name IS NOT NULL
    AND name NOT LIKE 'on%'
  UNION
  SELECT file, line, name FROM page_defs
),
used AS (
  SELECT DISTINCT name FROM tag WHERE kind LIKE 'reference.%' AND name IS NOT NULL
  UNION
  SELECT DISTINCT name FROM page_calls
)
SELECT d.file, d.line, d.name FROM defined d
WHERE NOT EXISTS (SELECT 1 FROM used u WHERE u.name = d.name)
ORDER BY d.file, d.line
