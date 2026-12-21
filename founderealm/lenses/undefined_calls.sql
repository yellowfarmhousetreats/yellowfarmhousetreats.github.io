-- caption: Bare function calls (name(), not x.name()) that no file of the site defines, in its JavaScript or its pages' inline scripts: file, line, name, where.
-- caveat: Its goal is 0, less the browser's own globals named in the list below; a name the site sets on window by assignment (window.x = ...) counts as defined only if a function of that name is declared.
-- caveat: Calls in handlers and inline scripts are read by text (page_calls); a call split across lines or built from a string is not read.
WITH defined AS (
  SELECT DISTINCT name FROM tag WHERE kind LIKE 'definition.%' AND name IS NOT NULL
  UNION SELECT DISTINCT name FROM page_defs
),
js_calls AS (
  SELECT t.file, t.line, t.name, 'js' AS "where"
  FROM tag t
  JOIN node f ON f.parent = t.id AND f.field = 'function' AND f.type = 'identifier'
  WHERE t.kind = 'reference.call' AND t.file NOT LIKE '%.min.js'
),
calls AS (SELECT * FROM js_calls UNION ALL SELECT * FROM page_calls)
SELECT c.file, c.line, c.name, c."where" FROM calls c
WHERE NOT EXISTS (SELECT 1 FROM defined d WHERE d.name = c.name)
  AND c.name NOT IN ('require', 'fetch', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame',
                     'alert', 'confirm', 'prompt', 'parseInt', 'parseFloat', 'isNaN', 'encodeURIComponent', 'decodeURIComponent',
                     'Number', 'String', 'Boolean', 'Array', 'Object', 'Date', 'Promise', 'Set', 'Map', 'Error', 'RegExp', 'JSON',
                     'structuredClone', 'queueMicrotask', 'gtag', 'dataLayer')
ORDER BY c.file, c.line
