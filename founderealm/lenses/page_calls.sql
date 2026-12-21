-- caption: Calls written where JavaScript's tags cannot see them: in a page's on* attributes, in an on*="..." handler written inside a JS string or template, and in the pages' inline scripts: file, line, name, where.
-- caveat: By text: each bare name( in the code, one not after a dot, so a method call (x.y()) is not counted; a name in a string that is not a handler is not read.
-- caveat: An inline script's comment lines (starting //, /* or *) are left out; a comment after code on its line is read as code.
-- caveat: Keywords that look like calls (if, for, while, switch, return, function, catch) are left out.
WITH attr AS (
  SELECT v.file, v.line, v.text, 'attribute' AS "where"
  FROM node v
  JOIN node q ON q.id = v.parent
  JOIN node a ON a.id = q.parent
  WHERE v.type = 'attribute_value'
    AND EXISTS (SELECT 1 FROM node n WHERE n.parent = a.id AND n.type = 'attribute_name' AND n.text ILIKE 'on%')
),
template AS (
  SELECT file, line, unnest(regexp_extract_all(text, 'on\w+="([^"]*)', 1)) AS text, 'js string' AS "where"
  FROM node
  WHERE type = 'string_fragment' AND regexp_matches(text, 'on\w+="')
),
inline AS (
  SELECT file, line, text, 'inline script' AS "where" FROM inline_script_lines
  WHERE NOT regexp_matches(ltrim(text), '^(//|/\*|\*)')
),
code AS (SELECT * FROM attr UNION ALL SELECT * FROM template UNION ALL SELECT * FROM inline)
SELECT file, line, name, "where"
FROM (SELECT file, line, "where", unnest(regexp_extract_all(text, '(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*\(', 1)) AS name FROM code)
WHERE name NOT IN ('if', 'for', 'while', 'switch', 'return', 'function', 'catch')
ORDER BY file, line, name
