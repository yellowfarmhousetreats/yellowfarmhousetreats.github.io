-- caption: Functions the pages define in their inline scripts, where tag cannot see them: file, line, name.
-- caveat: By text: a line holding "function name(" inside an inline script (inline_script_lines). An arrow function or a method assigned to a name is not counted.
SELECT file, line, unnest(regexp_extract_all(text, 'function\s+([A-Za-z_$][\w$]*)\s*\(', 1)) AS name
FROM inline_script_lines
WHERE regexp_matches(text, 'function\s+[A-Za-z_$]')
ORDER BY file, line
