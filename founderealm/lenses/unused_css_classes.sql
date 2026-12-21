-- caption: CSS classes the site's stylesheets style that no page, script or data file ever names: file, class, rules.
-- caveat: A class counts as named when its word appears anywhere in an html, js or json file of the site (not the *.min.* copies), as a whole word: in markup, a template, a string built at run time or a classList call. So a class built from parts at run time ("badge-" + kind) is missed only if no whole name of it is written anywhere.
-- caveat: Stylesheets read: styles.css, styles/*.css (not styles.min.css, which is styles.css minified). Its goal is 0, less classes only a browser adds.
WITH styled AS (
  SELECT n.file, c.text AS class
  FROM node n
  JOIN node c ON c.parent = n.id
  WHERE n.type = 'class_name' AND c.text IS NOT NULL
    AND (n.file = 'styles.css' OR (n.file LIKE 'styles/%' AND n.file LIKE '%.css'))
),
source AS (
  SELECT string_agg(content, ' ') AS text
  FROM read_text(['*.html', '*.js', 'components/*.js', 'scripts/*.js', '*.json'])
  WHERE filename NOT LIKE '%.min.%' AND filename NOT LIKE '%package%'
)
SELECT s.file, s.class, count(*) AS rules
FROM styled s, source
WHERE NOT regexp_matches(source.text, '(^|[^A-Za-z0-9_-])' || s.class || '($|[^A-Za-z0-9_-])')
GROUP BY s.file, s.class
ORDER BY s.file, s.class
