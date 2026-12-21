-- caption: Element ids the site's JavaScript asks for by getElementById that no page or template ever gives an element: file, line, id.
-- caveat: Asked: getElementById("literal") in the site's .js (not *.min.js) and in the pages' inline scripts (inline_script_lines, by text). An id built at run time (`size-${i}`) is not read.
-- caveat: Given: an id="..." attribute in any page, id="..." written in a JS string or template, or el.id = "literal" in the site's JS. An id set any other way is not read; check a hit's line.
-- caveat: Its goal is 0. A hit asked from a page that never holds that element (cart code run on the shop page) is guarded or not by its code: check whether it tests for null.
WITH asked_js AS (
  SELECT f.file, f.line, f.text AS id
  FROM node f
  JOIN node s ON s.id = f.parent AND s.type = 'string'
  JOIN node a ON a.id = s.parent AND a.type = 'arguments'
  JOIN node m ON m.parent = a.parent AND m.type = 'member_expression'
  JOIN node p ON p.parent = m.id AND p.type = 'property_identifier' AND p.text = 'getElementById'
  WHERE f.type = 'string_fragment' AND f.file NOT LIKE '%.min.js'
),
asked_inline AS (
  SELECT file, line, unnest(regexp_extract_all(text, 'getElementById\(\s*["'']([^"'']+)["'']', 1)) AS id
  FROM inline_script_lines
),
given_attr AS (
  SELECT v.text AS id
  FROM node v
  JOIN node q ON q.id = v.parent
  JOIN node a ON a.id = q.parent
  WHERE v.type = 'attribute_value'
    AND EXISTS (SELECT 1 FROM node n WHERE n.parent = a.id AND n.type = 'attribute_name' AND lower(n.text) = 'id')
),
given_js AS (
  SELECT unnest(regexp_extract_all(text, '\bid="([^"$]+)"', 1)) AS id
  FROM node WHERE type = 'string_fragment' AND text LIKE '%id="%'
),
given_set AS (
  SELECT f.text AS id
  FROM node e
  JOIN node m ON m.parent = e.id AND m.field = 'left' AND m.type = 'member_expression'
  JOIN node p ON p.parent = m.id AND p.type = 'property_identifier' AND p.text = 'id'
  JOIN node s ON s.parent = e.id AND s.field = 'right' AND s.type = 'string'
  JOIN node f ON f.parent = s.id AND f.type = 'string_fragment'
  WHERE e.type = 'assignment_expression'
),
given AS (SELECT id FROM given_attr UNION SELECT id FROM given_js UNION SELECT id FROM given_set),
asked AS (SELECT * FROM asked_js UNION ALL SELECT * FROM asked_inline)
SELECT file, line, id FROM asked
WHERE id NOT IN (SELECT id FROM given WHERE id IS NOT NULL)
ORDER BY id, file, line
