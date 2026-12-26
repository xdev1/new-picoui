-- Notes: a note's text is formatted, the rich text editor's HTML. The texts there are plain: each line becomes a
-- paragraph, its characters that mean something in HTML written out.

update notes_notes
set text = (
  select string_agg(
    '<p>' || replace(replace(replace(line, '&', '&amp;'), '<', '&lt;'), '>', '&gt;') || '</p>',
    ''
    order by position
  )
  from unnest(string_to_array(replace(text, E'\r', ''), E'\n')) with ordinality as lines (line, position)
)
where text <> '';
