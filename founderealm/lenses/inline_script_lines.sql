-- caption: Every line of the pages' own inline <script> blocks, which no grammar here tags: file, line, text.
-- caveat: Found by text, a line at a time: a block opens on a line with <script and no src=, and closes at </script>; a JSON-LD block (type="application/ld+json") is opened and closed but left out. Code on the same line as <script> is not read.
-- caveat: Pages are the *.html at the root and one folder down; a page elsewhere is not read.
WITH page AS (
  SELECT regexp_replace(replace(filename, '\', '/'), '^\./', '') AS file, string_split(content, chr(10)) AS text
  FROM read_text(['*.html', '*/*.html'])
),
line AS (
  SELECT file, i AS line, rtrim(text[i], chr(13)) AS text
  FROM page, range(1, len(text) + 1) AS r(i)
),
event AS (
  SELECT *,
    text ILIKE '%<script%' AND text NOT ILIKE '%src=%' AS opens,
    text ILIKE '%</script>%' AND NOT (text ILIKE '%<script%' AND text ILIKE '%src=%') AS closes
  FROM line
),
marked AS (
  SELECT *,
    sum(CASE WHEN opens THEN 1 WHEN closes THEN -1 ELSE 0 END) OVER (PARTITION BY file ORDER BY line) AS depth,
    last_value(CASE WHEN opens THEN text END IGNORE NULLS) OVER (PARTITION BY file ORDER BY line) AS opened_by
  FROM event
)
SELECT file, line, text FROM marked
WHERE depth > 0 AND NOT opens AND opened_by NOT ILIKE '%ld+json%'
ORDER BY file, line
